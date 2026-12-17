import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
  ShoppingCart,
  Package,
  Users,
  AlertTriangle,
  Star,
  IndianRupee,
  TrendingUp,
  TrendingDown,
  Clock,
  Eye,
  Boxes,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { analyticsService } from '../../services/otherServices';
import { formatPrice, formatDate } from '../../lib/utils';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const PERIOD_OPTIONS = [
  { key: '7d', label: '7D', params: { days: 7 } },
  { key: '30d', label: '30D', params: { days: 30 } },
  { key: '6m', label: '6M', params: { months: 6 } },
  { key: '12m', label: '12M', params: { months: 12 } },
];

export default function AdminDashboard() {
  const [periodKey, setPeriodKey] = useState('6m');
  const activePeriod = PERIOD_OPTIONS.find((p) => p.key === periodKey) || PERIOD_OPTIONS[2];

  const { data: statsData, isLoading: statsLoading, isError: statsError } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => analyticsService.getDashboardStats().then((r) => r.data),
    staleTime: 2 * 60_000,
  });

  const { data: revenueData, isLoading: revenueLoading } = useQuery({
    queryKey: ['revenue-chart', periodKey],
    queryFn: () => analyticsService.getRevenueChart(activePeriod.params).then((r) => r.data),
    staleTime: 2 * 60_000,
  });

  const { data: recentOrdersData, isLoading: ordersLoading } = useQuery({
    queryKey: ['recent-orders-admin'],
    queryFn: () => analyticsService.getRecentOrders({ limit: 6 }).then((r) => r.data),
    staleTime: 60_000,
  });

  const { data: topProductsData, isLoading: productsLoading } = useQuery({
    queryKey: ['top-products'],
    queryFn: () => analyticsService.getTopProducts({ limit: 5 }).then((r) => r.data),
    staleTime: 5 * 60_000,
  });

  const stats = statsData?.stats;
  const chartData = revenueData?.chart || [];
  const recentOrders = recentOrdersData?.orders || [];
  const topProducts = topProductsData?.products || [];
  const lowStockItems = stats?.products?.lowStockItems || [];

  const cards = [
    {
      title: 'Total Revenue',
      value: formatPrice(stats?.revenue?.total ?? 0),
      sub: `${formatPrice(stats?.revenue?.thisMonth ?? 0)} this month`,
      growth: Number(stats?.revenue?.growth ?? 0),
      icon: IndianRupee,
      iconStyle: 'bg-[#FAF5EB] text-[#8F6E2A] border-[#E8D7B5]',
      barWidth: 'w-4/5 bg-[#C69B45]',
    },
    {
      title: 'Total Orders',
      value: (stats?.orders?.total ?? 0).toLocaleString('en-IN'),
      sub: `${stats?.orders?.today ?? 0} placed today`,
      growth: Number(stats?.orders?.growth ?? 0),
      icon: ShoppingCart,
      iconStyle: 'bg-blue-50 text-blue-700 border-blue-200',
      barWidth: 'w-3/5 bg-blue-500',
    },
    {
      title: 'Total Products',
      value: (stats?.products?.total ?? 0).toLocaleString('en-IN'),
      sub: `${stats?.products?.lowStock ?? 0} low stock · ${stats?.products?.outOfStock ?? 0} out`,
      growth: null,
      icon: Package,
      iconStyle: 'bg-amber-50 text-amber-700 border-amber-200',
      barWidth: 'w-3/4 bg-amber-500',
    },
    {
      title: 'Total Customers',
      value: (stats?.users?.total ?? 0).toLocaleString('en-IN'),
      sub: `${stats?.users?.newThisMonth ?? 0} joined this month`,
      growth: Number(stats?.users?.growth ?? 0),
      icon: Users,
      iconStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      barWidth: 'w-2/3 bg-emerald-600',
    },
  ];

  const orderStatusSummary = [
    { label: 'Pending', count: stats?.orders?.pending ?? 0, dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-800 border-amber-200' },
    { label: 'Processing', count: stats?.orders?.processing ?? 0, dot: 'bg-indigo-500', pill: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
    { label: 'Shipped', count: stats?.orders?.shipped ?? 0, dot: 'bg-blue-500', pill: 'bg-blue-50 text-blue-800 border-blue-200' },
    { label: 'Delivered', count: stats?.orders?.delivered ?? 0, dot: 'bg-emerald-600', pill: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
    { label: 'Cancelled', count: stats?.orders?.cancelled ?? 0, dot: 'bg-red-500', pill: 'bg-red-50 text-red-700 border-red-200' },
  ];
  const totalOrderStatuses = Math.max(
    orderStatusSummary.reduce((sum, s) => sum + s.count, 0),
    1
  );

  const getOrderStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'delivered':
        return <Badge variant="success">Delivered</Badge>;
      case 'shipped':
        return <Badge variant="info">Shipped</Badge>;
      case 'processing':
      case 'packed':
        return <Badge variant="gold">{status}</Badge>;
      case 'confirmed':
        return <Badge variant="secondary">Confirmed</Badge>;
      case 'cancelled':
      case 'returned':
        return <Badge variant="destructive">{status}</Badge>;
      default:
        return <Badge variant="outline">{status || 'Pending'}</Badge>;
    }
  };

  const getPaymentBadge = (status) => {
    if (status === 'paid') return <Badge variant="success">Paid</Badge>;
    if (status === 'failed' || status === 'refunded') return <Badge variant="destructive">{status}</Badge>;
    return <Badge variant="outline">{status || 'Pending'}</Badge>;
  };

  return (
    <>
      <Helmet>
        <title>Dashboard — Tarini Admin</title>
      </Helmet>

      <div className="space-y-6 max-w-7xl mx-auto">
        <AdminPageHeader
          title="Store Overview"
          subtitle="Live revenue, orders, inventory, and customer metrics from your store."
          breadcrumbs={[{ label: 'Dashboard' }]}
          actions={
            <>
              <Button
                asChild
                variant="outline"
                className="border-[#EAE3DB] bg-white hover:bg-[#FAF8F5] text-[#24171A] text-xs h-9 px-3.5 rounded-xl"
              >
                <Link to="/admin/analytics">View Analytics</Link>
              </Button>
              <Button
                asChild
                className="bg-[#190D10] hover:bg-[#2E181E] text-[#E8D7B5] text-xs h-9 px-4 rounded-xl"
              >
                <Link to="/admin/products/new">+ Add Product</Link>
              </Button>
            </>
          }
        />

        {statsError && (
          <Card className="border border-red-200 bg-red-50/70 p-4 rounded-2xl text-xs text-red-700">
            Could not load dashboard metrics. Please refresh or check your database connection.
          </Card>
        )}

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {cards.map((card) => {
            const Icon = card.icon;
            const hasGrowth = card.growth !== null && card.growth !== undefined;
            const isPositive = (card.growth ?? 0) >= 0;

            return (
              <Card
                key={card.title}
                className="border border-[#EAE3DB] bg-white rounded-2xl p-5 shadow-xs hover:border-[#C69B45]/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <p className="text-xs font-medium text-[#777078]">{card.title}</p>
                    <p className="text-2xl font-semibold text-[#24171A] tracking-tight mt-1">
                      {statsLoading ? (
                        <span className="skeleton inline-block w-24 h-7 rounded" />
                      ) : (
                        card.value
                      )}
                    </p>
                  </div>
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${card.iconStyle}`}
                  >
                    <Icon size={18} />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] pt-1">
                  <span className="text-[#777078] truncate">{card.sub}</span>
                  {hasGrowth && (
                    <span
                      className={`inline-flex items-center gap-0.5 font-medium shrink-0 ${
                        isPositive ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                      {isPositive ? '+' : ''}
                      {card.growth}% MoM
                    </span>
                  )}
                </div>

                <div className="mt-3 h-1 w-full rounded-full bg-[#FAF8F5] overflow-hidden">
                  <div className={`h-full rounded-full ${card.barWidth}`} />
                </div>
              </Card>
            );
          })}
        </div>

        {/* Section A & B: Revenue Overview + Order Status */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Revenue Overview */}
          <Card className="xl:col-span-2 border border-[#EAE3DB] bg-white rounded-2xl p-4 sm:p-6 shadow-xs">
            <CardHeader className="p-0 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="font-serif text-lg text-[#24171A] font-normal">
                  Revenue Overview
                </CardTitle>
                <CardDescription className="text-xs text-[#777078]">
                  Paid sales performance in INR
                </CardDescription>
              </div>

              <div className="inline-flex items-center rounded-xl bg-[#FAF8F5] border border-[#EAE3DB] p-1 w-fit">
                {PERIOD_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setPeriodKey(opt.key)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      periodKey === opt.key
                        ? 'bg-[#190D10] text-[#E8D7B5]'
                        : 'text-[#777078] hover:text-[#24171A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {revenueLoading ? (
                <div className="skeleton h-[260px] w-full rounded-xl" />
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart data={chartData} margin={{ left: 0, right: 12, top: 8, bottom: 0 }}>
                    <defs>
                      <linearGradient id="tariniRevGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#C69B45" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#C69B45" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1ECE4" />
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#777078' }} />
                    <YAxis
                      width={52}
                      tick={{ fontSize: 10, fill: '#777078' }}
                      tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                    />
                    <Tooltip
                      formatter={(value, name) => [
                        name === 'revenue' ? formatPrice(value) : value,
                        name === 'revenue' ? 'Revenue' : 'Orders',
                      ]}
                      contentStyle={{
                        borderRadius: 12,
                        border: '1px solid #EAE3DB',
                        background: '#FFFFFF',
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#C69B45"
                      strokeWidth={2.5}
                      fill="url(#tariniRevGrad)"
                      dot={{ fill: '#C69B45', r: 3, stroke: '#FFFFFF', strokeWidth: 1.5 }}
                      activeDot={{ r: 5, fill: '#190D10' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Order Status */}
          <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 sm:p-6 shadow-xs flex flex-col justify-between">
            <div>
              <CardHeader className="p-0 mb-5 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="font-serif text-lg text-[#24171A] font-normal">
                    Order Status
                  </CardTitle>
                  <CardDescription className="text-xs text-[#777078]">
                    Live distribution across all orders
                  </CardDescription>
                </div>
                <Link
                  to="/admin/orders"
                  className="text-xs text-[#8F6E2A] hover:text-[#24171A] font-medium"
                >
                  View all
                </Link>
              </CardHeader>

              <div className="space-y-3.5">
                {orderStatusSummary.map((item) => {
                  const pct = Math.round((item.count / totalOrderStatuses) * 100);
                  return (
                    <div key={item.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-2 text-[#24171A] font-medium">
                          <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                          {item.label}
                        </span>
                        <span className="font-semibold text-[#24171A]">
                          {statsLoading ? '—' : item.count}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#FAF8F5] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${item.dot} transition-all`}
                          style={{ width: `${item.count > 0 ? Math.max(pct, 6) : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#EAE3DB] flex items-center justify-between text-xs text-[#777078]">
              <span>Total Orders Recorded</span>
              <span className="font-semibold text-[#24171A]">
                {(stats?.orders?.total ?? 0).toLocaleString('en-IN')}
              </span>
            </div>
          </Card>
        </div>

        {/* Section C & D: Recent Orders + Best-Selling Products */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Recent Orders */}
          <Card className="xl:col-span-2 border border-[#EAE3DB] bg-white rounded-2xl p-4 sm:p-6 shadow-xs overflow-hidden">
            <CardHeader className="p-0 mb-4 flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="font-serif text-lg text-[#24171A] font-normal">
                  Recent Orders
                </CardTitle>
                <CardDescription className="text-xs text-[#777078]">
                  Latest customer orders and payment statuses
                </CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm" className="text-xs text-[#8F6E2A]">
                <Link to="/admin/orders">Manage Orders</Link>
              </Button>
            </CardHeader>

            <CardContent className="p-0">
              {ordersLoading ? (
                <div className="space-y-3">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="skeleton h-12 rounded-xl" />
                  ))}
                </div>
              ) : recentOrders.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#777078]">
                  <Clock size={26} className="mx-auto mb-2 text-[#C69B45]/60" />
                  No orders have been placed yet.
                </div>
              ) : (
                <>
                  {/* Mobile cards */}
                  <div className="md:hidden divide-y divide-[#EAE3DB]">
                    {recentOrders.map((order) => {
                      const firstItem = order.items?.[0]?.name || 'Jewellery Order';
                      const extraCount = (order.items?.length || 0) - 1;
                      return (
                        <div key={order._id} className="py-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-[#24171A]">
                              #{order.orderNumber}
                            </span>
                            {getOrderStatusBadge(order.status)}
                          </div>
                          <p className="text-xs text-[#24171A] font-medium truncate">
                            {order.shippingAddress?.fullName || order.user?.name || 'Guest Customer'}
                          </p>
                          <p className="text-[11px] text-[#777078] truncate">
                            {firstItem}
                            {extraCount > 0 ? ` +${extraCount} more` : ''} · {formatDate(order.createdAt)}
                          </p>
                          <div className="flex items-center justify-between pt-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-[#24171A]">
                                {formatPrice(order.totalPrice)}
                              </span>
                              {getPaymentBadge(order.paymentStatus)}
                            </div>
                            <Button asChild variant="outline" size="sm" className="h-7 px-2.5 text-xs">
                              <Link to={`/admin/orders/${order._id}`}>
                                <Eye size={12} /> View
                              </Link>
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop table */}
                  <div className="hidden md:block overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-[#EAE3DB]">
                          <TableHead className="text-xs text-[#777078]">Order ID</TableHead>
                          <TableHead className="text-xs text-[#777078]">Customer</TableHead>
                          <TableHead className="text-xs text-[#777078]">Product</TableHead>
                          <TableHead className="text-xs text-[#777078]">Amount</TableHead>
                          <TableHead className="text-xs text-[#777078]">Payment</TableHead>
                          <TableHead className="text-xs text-[#777078]">Status</TableHead>
                          <TableHead className="text-right text-xs text-[#777078]">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {recentOrders.map((order) => {
                          const firstItem = order.items?.[0]?.name || 'Jewellery Order';
                          const extraCount = (order.items?.length || 0) - 1;
                          return (
                            <TableRow key={order._id} className="border-[#EAE3DB] hover:bg-[#FAF8F5]/70">
                              <TableCell className="font-mono text-xs font-semibold text-[#24171A]">
                                #{order.orderNumber}
                                <span className="block font-sans font-normal text-[10px] text-[#777078]">
                                  {formatDate(order.createdAt)}
                                </span>
                              </TableCell>
                              <TableCell className="text-xs text-[#24171A]">
                                {order.shippingAddress?.fullName || order.user?.name || 'Guest'}
                              </TableCell>
                              <TableCell className="text-xs text-[#777078] max-w-[180px] truncate">
                                {firstItem}
                                {extraCount > 0 ? ` +${extraCount}` : ''}
                              </TableCell>
                              <TableCell className="text-xs font-semibold text-[#24171A]">
                                {formatPrice(order.totalPrice)}
                              </TableCell>
                              <TableCell>{getPaymentBadge(order.paymentStatus)}</TableCell>
                              <TableCell>{getOrderStatusBadge(order.status)}</TableCell>
                              <TableCell className="text-right">
                                <Button asChild variant="ghost" size="icon-sm">
                                  <Link to={`/admin/orders/${order._id}`} title="View Order">
                                    <Eye size={14} className="text-[#777078]" />
                                  </Link>
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Best-Selling Products */}
          <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 sm:p-6 shadow-xs">
            <CardHeader className="p-0 mb-4 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="font-serif text-lg text-[#24171A] font-normal">
                  Best-Selling Products
                </CardTitle>
                <CardDescription className="text-xs text-[#777078]">
                  Units sold and product revenue
                </CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm" className="text-xs text-[#8F6E2A]">
                <Link to="/admin/products">Catalog</Link>
              </Button>
            </CardHeader>
            <CardContent className="p-0 space-y-3">
              {productsLoading ? (
                [...Array(4)].map((_, i) => <div key={i} className="skeleton h-12 rounded-xl" />)
              ) : topProducts.length === 0 ? (
                <p className="py-10 text-center text-xs text-[#777078]">No products found.</p>
              ) : (
                topProducts.map((product) => (
                  <Link
                    key={product._id}
                    to={`/admin/products/${product._id}/edit`}
                    className="flex items-center gap-3 p-2 rounded-xl hover:bg-[#FAF8F5] transition-colors"
                  >
                    <Avatar className="w-11 h-11 rounded-lg border border-[#EAE3DB] shrink-0">
                      <AvatarImage src={product.images?.[0]?.url} alt={product.name} className="object-cover" />
                      <AvatarFallback className="bg-[#FAF5EB] text-[#8F6E2A] text-xs font-semibold">
                        TJ
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-[#24171A] truncate">{product.name}</p>
                      <p className="text-[11px] text-[#777078] truncate">
                        {product.category?.name || 'Jewellery'} · {product.soldCount ?? 0} sold
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-semibold text-[#24171A]">
                        {formatPrice(product.revenue || 0)}
                      </p>
                      <p className="text-[10px] text-[#777078]">
                        {formatPrice(product.discountPrice || product.price)}
                      </p>
                    </div>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Section E: Inventory Overview & Moderation Alerts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2 border border-[#EAE3DB] bg-white rounded-2xl p-4 sm:p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EAE3DB]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#FAF5EB] border border-[#E8D7B5] flex items-center justify-center text-[#8F6E2A]">
                  <Boxes size={17} />
                </div>
                <div>
                  <h2 className="font-serif text-base text-[#24171A]">Inventory Overview</h2>
                  <p className="text-[11px] text-[#777078]">
                    {stats?.products?.totalStock ?? 0} total units across active products
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <Badge variant="gold">{stats?.products?.lowStock ?? 0} Low Stock</Badge>
                <Badge variant="destructive">{stats?.products?.outOfStock ?? 0} Out of Stock</Badge>
              </div>
            </div>

            {lowStockItems.length === 0 ? (
              <p className="py-5 text-xs text-[#777078]">All active products have healthy stock levels.</p>
            ) : (
              <div className="divide-y divide-[#EAE3DB] mt-2">
                {lowStockItems.map((item) => (
                  <div key={item._id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AlertTriangle
                        size={14}
                        className={item.stock === 0 ? 'text-red-500 shrink-0' : 'text-amber-600 shrink-0'}
                      />
                      <span className="text-xs font-medium text-[#24171A] truncate">{item.name}</span>
                      <span className="hidden sm:inline text-[11px] text-[#777078] font-mono">
                        {item.sku || ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={item.stock === 0 ? 'destructive' : 'warning'} className="text-[10px]">
                        {item.stock === 0 ? 'Out of stock' : `${item.stock} left`}
                      </Badge>
                      <Button asChild variant="outline" size="sm" className="h-7 px-2.5 text-xs">
                        <Link to={`/admin/products/${item._id}/edit`}>Restock</Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 shrink-0">
                <Star size={17} />
              </div>
              <div>
                <h2 className="font-serif text-base text-[#24171A]">Pending Reviews</h2>
                <p className="text-xs text-[#777078] mt-1">
                  <strong className="text-[#24171A]">{stats?.pendingReviews ?? 0}</strong> customer{' '}
                  {(stats?.pendingReviews ?? 0) === 1 ? 'review' : 'reviews'} waiting for approval before appearing on product pages.
                </p>
              </div>
            </div>
            <Button
              asChild
              variant="outline"
              className="w-full border-[#EAE3DB] hover:bg-[#FAF8F5] text-xs h-9"
            >
              <Link to="/admin/reviews">Moderate Reviews</Link>
            </Button>
          </Card>
        </div>
      </div>
    </>
  );
}
