const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Review = require('../models/Review');

// ── Dashboard Stats ────────────────────────────────────────────────────────────
exports.getDashboardStats = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

    const [
      totalRevenue,
      monthRevenue,
      lastMonthRevenue,
      totalOrders,
      todayOrders,
      lastMonthOrders,
      thisMonthOrders,
      orderStatusCounts,
      totalProducts,
      lowStockProducts,
      outOfStockProducts,
      stockTotals,
      lowStockItems,
      totalUsers,
      newUsersThisMonth,
      newUsersLastMonth,
      pendingReviews,
    ] = await Promise.all([
      Order.aggregate([{ $match: { paymentStatus: 'paid' } }, { $group: { _id: null, total: { $sum: '$totalPrice' } } }]),
      Order.aggregate([{ $match: { paymentStatus: 'paid', createdAt: { $gte: startOfMonth } } }, { $group: { _id: null, total: { $sum: '$totalPrice' } } }]),
      Order.aggregate([{ $match: { paymentStatus: 'paid', createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth } } }, { $group: { _id: null, total: { $sum: '$totalPrice' } } }]),
      Order.countDocuments(),
      Order.countDocuments({ createdAt: { $gte: startOfToday } }),
      Order.countDocuments({ createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth } }),
      Order.countDocuments({ createdAt: { $gte: startOfMonth } }),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ stock: { $lte: 5, $gt: 0 }, isActive: true }),
      Product.countDocuments({ stock: 0, isActive: true }),
      Product.aggregate([{ $match: { isActive: true } }, { $group: { _id: null, totalStock: { $sum: '$stock' } } }]),
      Product.find({ stock: { $lte: 5 }, isActive: true })
        .sort({ stock: 1 })
        .limit(5)
        .select('name slug sku stock price images')
        .lean(),
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'user', createdAt: { $gte: startOfMonth } }),
      User.countDocuments({ role: 'user', createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth } }),
      Review.countDocuments({ status: 'pending' }),
    ]);

    const totalRev = totalRevenue[0]?.total || 0;
    const monthRev = monthRevenue[0]?.total || 0;
    const lastMonthRev = lastMonthRevenue[0]?.total || 0;
    const revenueGrowth =
      lastMonthRev > 0
        ? Number((((monthRev - lastMonthRev) / lastMonthRev) * 100).toFixed(1))
        : monthRev > 0
        ? 100
        : 0;

    const ordersGrowth =
      lastMonthOrders > 0
        ? Number((((thisMonthOrders - lastMonthOrders) / lastMonthOrders) * 100).toFixed(1))
        : thisMonthOrders > 0
        ? 100
        : 0;

    const usersGrowth =
      newUsersLastMonth > 0
        ? Number((((newUsersThisMonth - newUsersLastMonth) / newUsersLastMonth) * 100).toFixed(1))
        : newUsersThisMonth > 0
        ? 100
        : 0;

    const statusMap = {};
    for (const row of orderStatusCounts) {
      statusMap[row._id || 'pending'] = row.count;
    }

    res.status(200).json({
      success: true,
      stats: {
        revenue: { total: totalRev, thisMonth: monthRev, lastMonth: lastMonthRev, growth: revenueGrowth },
        orders: {
          total: totalOrders,
          today: todayOrders,
          thisMonth: thisMonthOrders,
          lastMonth: lastMonthOrders,
          growth: ordersGrowth,
          pending: statusMap.pending || 0,
          confirmed: statusMap.confirmed || 0,
          processing: (statusMap.processing || 0) + (statusMap.packed || 0),
          shipped: statusMap.shipped || 0,
          delivered: statusMap.delivered || 0,
          cancelled: (statusMap.cancelled || 0) + (statusMap.returned || 0),
        },
        products: {
          total: totalProducts,
          totalStock: stockTotals[0]?.totalStock || 0,
          lowStock: lowStockProducts,
          outOfStock: outOfStockProducts,
          lowStockItems,
        },
        users: {
          total: totalUsers,
          newThisMonth: newUsersThisMonth,
          lastMonth: newUsersLastMonth,
          growth: usersGrowth,
        },
        pendingReviews,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Revenue & Customer Growth Chart (supports days=7|30 or months=6|12) ────────
exports.getRevenueChart = async (req, res, next) => {
  try {
    const days = req.query.days ? parseInt(req.query.days, 10) : null;
    const months = parseInt(req.query.months, 10) || 12;
    const now = new Date();

    if (days && days > 0) {
      const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1);
      startDate.setHours(0, 0, 0, 0);

      const [revenueData, userData] = await Promise.all([
        Order.aggregate([
          { $match: { paymentStatus: 'paid', createdAt: { $gte: startDate } } },
          {
            $group: {
              _id: {
                year: { $year: '$createdAt' },
                month: { $month: '$createdAt' },
                day: { $dayOfMonth: '$createdAt' },
              },
              revenue: { $sum: '$totalPrice' },
              orders: { $sum: 1 },
            },
          },
        ]),
        User.aggregate([
          { $match: { role: 'user', createdAt: { $gte: startDate } } },
          {
            $group: {
              _id: {
                year: { $year: '$createdAt' },
                month: { $month: '$createdAt' },
                day: { $dayOfMonth: '$createdAt' },
              },
              customers: { $sum: 1 },
            },
          },
        ]),
      ]);

      const revMap = new Map(
        revenueData.map((r) => [`${r._id.year}-${r._id.month}-${r._id.day}`, r])
      );
      const userMap = new Map(
        userData.map((u) => [`${u._id.year}-${u._id.month}-${u._id.day}`, u.customers])
      );

      const chart = [];
      for (let i = 0; i < days; i++) {
        const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
        const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
        const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
        const revMatch = revMap.get(key);
        chart.push({
          month: label,
          label,
          revenue: revMatch ? revMatch.revenue : 0,
          orders: revMatch ? revMatch.orders : 0,
          customers: userMap.get(key) || 0,
        });
      }

      return res.status(200).json({ success: true, chart });
    }

    const startDate = new Date(now.getFullYear(), now.getMonth() - months + 1, 1);
    startDate.setHours(0, 0, 0, 0);

    const [revenueData, userData] = await Promise.all([
      Order.aggregate([
        { $match: { paymentStatus: 'paid', createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            revenue: { $sum: '$totalPrice' },
            orders: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      User.aggregate([
        { $match: { role: 'user', createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            customers: { $sum: 1 },
          },
        },
      ]),
    ]);

    const lookup = new Map(
      revenueData.map((item) => [`${item._id.year}-${item._id.month}`, item])
    );
    const userLookup = new Map(
      userData.map((u) => [`${u._id.year}-${u._id.month}`, u.customers])
    );

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const chart = [];
    for (let i = 0; i < months; i++) {
      const d = new Date(startDate.getFullYear(), startDate.getMonth() + i, 1);
      const year = d.getFullYear();
      const monthNum = d.getMonth() + 1;
      const key = `${year}-${monthNum}`;
      const match = lookup.get(key);
      const label = `${monthNames[monthNum - 1]} ${year}`;
      chart.push({
        month: label,
        label,
        revenue: match ? match.revenue : 0,
        orders: match ? match.orders : 0,
        customers: userLookup.get(key) || 0,
      });
    }

    res.status(200).json({ success: true, chart });
  } catch (error) {
    next(error);
  }
};

// ── Top Products ───────────────────────────────────────────────────────────────
exports.getTopProducts = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 10;

    const topProducts = await Product.find({ isActive: true })
      .populate('category', 'name slug')
      .sort({ soldCount: -1, ratings: -1 })
      .limit(limit)
      .select('name slug category images price discountPrice soldCount ratings numReviews stock')
      .lean();

    const products = topProducts.map((p) => ({
      ...p,
      revenue: (p.discountPrice || p.price || 0) * (p.soldCount || 0),
    }));

    res.status(200).json({ success: true, products });
  } catch (error) {
    next(error);
  }
};

// ── Top Categories ─────────────────────────────────────────────────────────────
exports.getTopCategories = async (req, res, next) => {
  try {
    const topCategories = await Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'product',
        },
      },
      { $unwind: '$product' },
      {
        $group: {
          _id: '$product.category',
          totalSold: { $sum: '$items.quantity' },
          revenue: { $sum: { $multiply: ['$items.quantity', { $ifNull: ['$items.discountPrice', '$items.price'] }] } },
        },
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: '$category' },
      { $sort: { revenue: -1 } },
      { $limit: 6 },
      { $project: { categoryName: '$category.name', totalSold: 1, revenue: 1 } },
    ]);

    res.status(200).json({ success: true, categories: topCategories });
  } catch (error) {
    next(error);
  }
};

// ── Recent Orders ──────────────────────────────────────────────────────────────
exports.getRecentOrders = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 10;
    const orders = await Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit)
      .select('orderNumber user shippingAddress items totalPrice status paymentStatus paymentMethod createdAt')
      .lean();
    res.status(200).json({ success: true, orders });
  } catch (error) {
    next(error);
  }
};

// ── Order Status Distribution ──────────────────────────────────────────────────
exports.getOrderStatusStats = async (req, res, next) => {
  try {
    const stats = await Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);
    res.status(200).json({ success: true, stats });
  } catch (error) {
    next(error);
  }
};
