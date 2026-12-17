import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import { analyticsService } from '../../services/otherServices';
import { formatPrice } from '../../lib/utils';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { BarChart3, Download, TrendingUp, ShoppingCart, Users } from 'lucide-react';
import { toast } from 'sonner';

const RANGE_OPTIONS = [
  { key: '7d', label: 'Last 7 Days', params: { days: 7 } },
  { key: '30d', label: 'Last 30 Days', params: { days: 30 } },
  { key: '6m', label: '6 Months', params: { months: 6 } },
  { key: '12m', label: '12 Months', params: { months: 12 } },
];

export default function AdminAnalytics() {
  const [rangeKey, setRangeKey] = useState('12m');
  const activeRange = RANGE_OPTIONS.find((r) => r.key === rangeKey) || RANGE_OPTIONS[3];

  const { data: statsData } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => analyticsService.getDashboardStats().then((r) => r.data),
  });

  const { data: revenueData, isLoading: revenueLoading } = useQuery({
    queryKey: ['revenue-analytics', rangeKey],
    queryFn: () => analyticsService.getRevenueChart(activeRange.params).then((r) => r.data),
  });

  const { data: topCategoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories-analytics'],
    queryFn: () => analyticsService.getTopCategories().then((r) => r.data),
  });

  const { data: topProductsData, isLoading: productsLoading } = useQuery({
    queryKey: ['top-products-analytics'],
    queryFn: () => analyticsService.getTopProducts({ limit: 8 }).then((r) => r.data),
  });

  const chartData = revenueData?.chart || [];
  const categories = topCategoriesData?.categories || [];
  const topProducts = topProductsData?.products || [];
  const stats = statsData?.stats;

  const totalRevenue = chartData.reduce((sum, item) => sum + (item.revenue || 0), 0);
  const totalPaidOrders = chartData.reduce((sum, item) => sum + (item.orders || 0), 0);
  const totalNewCustomers = chartData.reduce((sum, item) => sum + (item.customers || 0), 0);

  const handleExportCsv = () => {
    const lines = [
      ['Period', 'Revenue (INR)', 'Paid Orders', 'New Customers'].join(','),
      ...chartData.map((row) =>
        [`"${row.month}"`, row.revenue || 0, row.orders || 0, row.customers || 0].join(',')
      ),
      '',
      ['Category', 'Units Sold', 'Revenue (INR)'].join(','),
      ...categories.map((c) => [`"${c.categoryName}"`, c.totalSold || 0, c.revenue || 0].join(',')),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tarini-analytics-${rangeKey}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Analytics report exported.');
  };

  return (
    <>
      <Helmet>
        <title>Analytics — Tarini Admin</title>
      </Helmet>

      <div className="space-y-6 max-w-7xl mx-auto">
        <AdminPageHeader
          title="Sales & Store Analytics"
          subtitle="Analyze revenue, order volume, customer signups, and category performance."
          badge={activeRange.label}
          breadcrumbs={[{ label: 'Analytics' }]}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-xl bg-white border border-[#EAE3DB] p-1">
                {RANGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setRangeKey(opt.key)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      rangeKey === opt.key
                        ? 'bg-[#190D10] text-[#E8D7B5]'
                        : 'text-[#777078] hover:text-[#24171A]'
                    }`}
                  >
                    {opt.key.toUpperCase()}
                  </button>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={handleExportCsv}
                className="border-[#EAE3DB] bg-white hover:bg-[#FAF8F5] text-xs h-9 px-3 rounded-xl"
              >
                <Download size={14} /> Export CSV
              </Button>
            </div>
          }
        />

        {/* Summary Metrics for Selected Range */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#777078] font-medium">Period Revenue</p>
              <TrendingUp size={16} className="text-[#C69B45]" />
            </div>
            <p className="text-2xl font-semibold text-[#24171A] mt-2">{formatPrice(totalRevenue)}</p>
            <p className="text-[11px] text-[#777078] mt-1">{activeRange.label}</p>
          </Card>

          <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#777078] font-medium">Paid Orders</p>
              <ShoppingCart size={16} className="text-blue-600" />
            </div>
            <p className="text-2xl font-semibold text-[#24171A] mt-2">
              {totalPaidOrders.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-[#777078] mt-1">
              {stats?.orders?.total ?? 0} total orders all-time
            </p>
          </Card>

          <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#777078] font-medium">Customer Growth</p>
              <Users size={16} className="text-emerald-600" />
            </div>
            <p className="text-2xl font-semibold text-[#24171A] mt-2">
              {totalNewCustomers.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-[#777078] mt-1">
              New signups in {activeRange.label.toLowerCase()}
            </p>
          </Card>
        </div>

        {/* Revenue & Orders Trend Chart */}
        <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 sm:p-6 shadow-xs">
          <CardHeader className="p-0 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="font-serif text-lg text-[#24171A] font-normal">
                Revenue & Sales Trend
              </CardTitle>
              <CardDescription className="text-xs text-[#777078]">
                Paid order revenue across {activeRange.label.toLowerCase()}
              </CardDescription>
            </div>
            <Badge variant="gold" className="w-fit">
              {totalPaidOrders > 0 ? `${formatPrice(totalRevenue)} (${totalPaidOrders} Paid)` : '0 Paid Orders Yet'}
            </Badge>
          </CardHeader>
          <CardContent className="p-0">
            {revenueLoading ? (
              <div className="skeleton h-72 w-full rounded-xl" />
            ) : (
              <ResponsiveContainer width="100%" height={290}>
                <AreaChart data={chartData} margin={{ left: 0, right: 12, top: 8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="analyticsRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C69B45" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#C69B45" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1ECE4" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#777078' }} />
                  <YAxis
                    width={54}
                    tick={{ fontSize: 11, fill: '#777078' }}
                    tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                  />
                  <Tooltip
                    formatter={(val, name) => [
                      name === 'revenue' ? formatPrice(val) : val,
                      name === 'revenue' ? 'Revenue' : 'Paid Orders',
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
                    fill="url(#analyticsRevGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Customer Growth + Order Volume Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 sm:p-6 shadow-xs">
            <CardHeader className="p-0 mb-4">
              <CardTitle className="font-serif text-base text-[#24171A] font-normal">
                Order Volume
              </CardTitle>
              <CardDescription className="text-xs text-[#777078]">
                Completed orders over time
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1ECE4" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#777078' }} />
                  <YAxis allowDecimals={false} width={32} tick={{ fontSize: 10, fill: '#777078' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #EAE3DB', fontSize: 12 }}
                  />
                  <Bar dataKey="orders" name="Orders" fill="#190D10" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 sm:p-6 shadow-xs">
            <CardHeader className="p-0 mb-4">
              <CardTitle className="font-serif text-base text-[#24171A] font-normal">
                Customer Growth
              </CardTitle>
              <CardDescription className="text-xs text-[#777078]">
                New customer registrations
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1ECE4" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#777078' }} />
                  <YAxis allowDecimals={false} width={32} tick={{ fontSize: 10, fill: '#777078' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #EAE3DB', fontSize: 12 }}
                  />
                  <Bar dataKey="customers" name="New Customers" fill="#C69B45" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Category Performance Tabs */}
        <Tabs defaultValue="revenue" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-lg sm:text-xl text-[#24171A]">Category Performance</h2>
              <p className="text-xs text-[#777078]">
                Revenue and units sold by jewellery category
              </p>
            </div>
            <TabsList className="bg-white border border-[#EAE3DB] p-1 rounded-xl w-full sm:w-auto">
              <TabsTrigger value="revenue" className="text-xs rounded-lg flex-1 sm:flex-initial">
                By Revenue (₹)
              </TabsTrigger>
              <TabsTrigger value="volume" className="text-xs rounded-lg flex-1 sm:flex-initial">
                By Units Sold
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="revenue">
            <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 sm:p-6 shadow-xs">
              <CardContent className="p-0">
                {categoriesLoading ? (
                  <div className="skeleton h-60 w-full rounded-xl" />
                ) : categories.length === 0 ? (
                  <div className="h-56 flex flex-col items-center justify-center text-center text-[#777078]">
                    <BarChart3 size={30} className="text-[#C69B45]/50 mb-2" />
                    <p className="text-sm font-medium text-[#24171A]">No category sales data yet</p>
                    <p className="text-xs mt-1">
                      Category breakdown will appear once paid orders are placed.
                    </p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={categories}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F1ECE4" />
                      <XAxis dataKey="categoryName" tick={{ fontSize: 11, fill: '#777078' }} />
                      <YAxis
                        width={54}
                        tick={{ fontSize: 11, fill: '#777078' }}
                        tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                      />
                      <Tooltip
                        formatter={(val) => [formatPrice(val), 'Revenue']}
                        contentStyle={{ borderRadius: 12, border: '1px solid #EAE3DB', fontSize: 12 }}
                      />
                      <Bar dataKey="revenue" fill="#C69B45" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="volume">
            <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 sm:p-6 shadow-xs">
              <CardContent className="p-0">
                {categoriesLoading ? (
                  <div className="skeleton h-60 w-full rounded-xl" />
                ) : categories.length === 0 ? (
                  <div className="h-56 flex flex-col items-center justify-center text-center text-[#777078]">
                    <BarChart3 size={30} className="text-[#C69B45]/50 mb-2" />
                    <p className="text-sm font-medium text-[#24171A]">No category unit sales yet</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={categories}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F1ECE4" />
                      <XAxis dataKey="categoryName" tick={{ fontSize: 11, fill: '#777078' }} />
                      <YAxis allowDecimals={false} width={36} tick={{ fontSize: 11, fill: '#777078' }} />
                      <Tooltip
                        formatter={(val) => [`${val} units`, 'Sold']}
                        contentStyle={{ borderRadius: 12, border: '1px solid #EAE3DB', fontSize: 12 }}
                      />
                      <Bar dataKey="totalSold" fill="#190D10" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Product Performance Table */}
        <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 sm:p-6 shadow-xs overflow-hidden">
          <CardHeader className="p-0 mb-4">
            <CardTitle className="font-serif text-lg text-[#24171A] font-normal">
              Product Performance
            </CardTitle>
            <CardDescription className="text-xs text-[#777078]">
              Top jewellery items by sales volume and rating
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {productsLoading ? (
              <div className="skeleton h-40 w-full rounded-xl" />
            ) : topProducts.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#777078]">No products available.</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-[#EAE3DB]">
                      <TableHead className="text-xs text-[#777078]">Product</TableHead>
                      <TableHead className="text-xs text-[#777078]">Category</TableHead>
                      <TableHead className="text-xs text-[#777078]">Price</TableHead>
                      <TableHead className="text-xs text-[#777078]">Units Sold</TableHead>
                      <TableHead className="text-xs text-[#777078]">Revenue</TableHead>
                      <TableHead className="text-right text-xs text-[#777078]">Stock</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {topProducts.map((p) => (
                      <TableRow key={p._id} className="border-[#EAE3DB]">
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <Avatar className="w-9 h-9 rounded-lg border border-[#EAE3DB]">
                              <AvatarImage src={p.images?.[0]?.url} alt={p.name} className="object-cover" />
                              <AvatarFallback className="bg-[#FAF5EB] text-[#8F6E2A] text-[10px]">
                                TJ
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-xs font-medium text-[#24171A] truncate max-w-[200px]">
                              {p.name}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-[#777078]">
                          {p.category?.name || '—'}
                        </TableCell>
                        <TableCell className="text-xs text-[#24171A]">
                          {formatPrice(p.discountPrice || p.price)}
                        </TableCell>
                        <TableCell className="text-xs text-[#24171A]">{p.soldCount ?? 0}</TableCell>
                        <TableCell className="text-xs font-semibold text-[#24171A]">
                          {formatPrice(p.revenue || 0)}
                        </TableCell>
                        <TableCell className="text-right text-xs text-[#777078]">{p.stock}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
