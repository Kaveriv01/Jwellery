import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import { analyticsService } from '../../services/otherServices';
import { formatPrice } from '../../lib/utils';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { TrendingUp, BarChart3 } from 'lucide-react';

export default function AdminAnalytics() {
  const { data: revenueData, isLoading: revenueLoading } = useQuery({
    queryKey: ['revenue-analytics'],
    queryFn: () => analyticsService.getRevenueChart({ months: 12 }).then((r) => r.data),
  });

  const { data: topCategoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories-analytics'],
    queryFn: () => analyticsService.getTopCategories().then((r) => r.data),
  });

  const chartData = revenueData?.chart || [];
  const categories = topCategoriesData?.categories || [];
  const totalRevenue = chartData.reduce((sum, item) => sum + (item.revenue || 0), 0);
  const totalPaidOrders = chartData.reduce((sum, item) => sum + (item.orders || 0), 0);

  return (
    <>
      <Helmet><title>Financial & Category Analytics — Admin Suite | Tarini</title></Helmet>

      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif text-2xl sm:text-3xl text-gray-900 font-light tracking-wide">
                Financial & Market Intelligence
              </h1>
              <Badge variant="gold" className="text-[10px]">
                Fiscal 2026
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-[#756A63] mt-1 font-light">
              Deep dive into seasonal gold demand, gross jewellery revenue trajectories, and category acquisitions.
            </p>
          </div>
        </div>

        {/* 12-Month Revenue Area Chart using shadcn Card */}
        <Card className="border border-[#DED3C4]/60 bg-white rounded-2xl p-4 sm:p-6 shadow-xs">
          <CardHeader className="p-0 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="font-serif text-lg text-gray-900 font-normal">
                Annual Revenue Expansion Curve
              </CardTitle>
              <CardDescription className="text-xs text-[#756A63]">
                Cumulative gross order valuations across all collections
              </CardDescription>
            </div>
            <Badge variant="gold" className="w-fit">
              {totalPaidOrders > 0 ? `${formatPrice(totalRevenue)} (${totalPaidOrders} Paid Orders)` : '0 Paid Orders Yet'}
            </Badge>
          </CardHeader>
          <CardContent className="p-0">
            {revenueLoading ? (
              <div className="skeleton h-80 w-full rounded-xl animate-pulse" />
            ) : (
              <div className="space-y-3">
                {totalRevenue === 0 && (
                  <div className="flex items-start sm:items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-50/70 border border-amber-200/70 text-xs text-[#8C6D2D]">
                    <TrendingUp size={14} className="shrink-0 mt-0.5 sm:mt-0" />
                    <span>No paid orders recorded yet — the timeline shows ₹0 across the last 12 months and will update automatically as orders are paid.</span>
                  </div>
                )}
                <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={chartData} margin={{ left: 0, right: 12, top: 8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C5A059" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#C5A059" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f2ede4" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#8C6D2D' }} />
                  <YAxis width={48} tick={{ fontSize: 10, fill: '#8C6D2D' }} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                  <Tooltip 
                    formatter={(v) => [formatPrice(v), 'Gross Billing']} 
                    contentStyle={{ borderRadius: 12, border: '1px solid #DED3C4', background: '#FFFFFF', fontSize: 12 }} 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="revenue" 
                    stroke="#C5A059" 
                    strokeWidth={2.8} 
                    fillOpacity={1} 
                    fill="url(#colorRevenue)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Category breakdown bar charts using shadcn Tabs & Card */}
        <Tabs defaultValue="revenue" className="w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <h2 className="font-serif text-lg text-gray-900 font-normal">Category Analytics</h2>
            <TabsList className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex">
              <TabsTrigger value="revenue" className="text-[11px] sm:text-xs px-2 sm:px-3.5">By Gross Valuation (₹)</TabsTrigger>
              <TabsTrigger value="volume" className="text-[11px] sm:text-xs px-2 sm:px-3.5">By Units Acquired</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="revenue">
            <Card className="border border-[#DED3C4]/60 bg-white rounded-2xl p-4 sm:p-6 shadow-xs">
              <CardHeader className="p-0 mb-4">
                <CardTitle className="font-serif text-base text-gray-900 font-normal">
                  Category Gross Revenue Contributions
                </CardTitle>
                <CardDescription className="text-xs text-[#756A63]">
                  High jewellery collections ranked by customer gross spending
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {categoriesLoading ? (
                  <div className="skeleton h-64 w-full rounded-xl animate-pulse" />
                ) : categories.length === 0 ? (
                  <div className="h-64 flex flex-col items-center justify-center text-center text-[#756A63]">
                    <BarChart3 size={32} className="text-[#C5A059]/50 mb-2" />
                    <p className="text-sm font-medium text-gray-800">No category revenue data yet</p>
                    <p className="text-xs font-light mt-1">Category revenue contributions will appear here once paid orders are placed.</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={categories}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f2ede4" />
                      <XAxis dataKey="categoryName" tick={{ fontSize: 11, fill: '#8C6D2D' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#8C6D2D' }} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                      <Tooltip 
                        formatter={(v) => [formatPrice(v), 'Revenue']} 
                        contentStyle={{ borderRadius: 12, border: '1px solid #DED3C4', fontSize: 12 }} 
                      />
                      <Bar dataKey="revenue" fill="#C5A059" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="volume">
            <Card className="border border-[#DED3C4]/60 bg-white rounded-2xl p-4 sm:p-6 shadow-xs">
              <CardHeader className="p-0 mb-4">
                <CardTitle className="font-serif text-base text-gray-900 font-normal">
                  Category Volume Distribution (Units Sold)
                </CardTitle>
                <CardDescription className="text-xs text-[#756A63]">
                  Pieces crafted and delivered across each atelier category
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {categoriesLoading ? (
                  <div className="skeleton h-64 w-full rounded-xl animate-pulse" />
                ) : categories.length === 0 ? (
                  <div className="h-64 flex flex-col items-center justify-center text-center text-[#756A63]">
                    <BarChart3 size={32} className="text-[#C5A059]/50 mb-2" />
                    <p className="text-sm font-medium text-gray-800">No category unit sales yet</p>
                    <p className="text-xs font-light mt-1">Sold unit counts by category will appear here once paid orders are placed.</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={categories}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f2ede4" />
                      <XAxis dataKey="categoryName" tick={{ fontSize: 11, fill: '#8C6D2D' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#8C6D2D' }} />
                      <Tooltip 
                        formatter={(v) => [v, 'Units Acquired']} 
                        contentStyle={{ borderRadius: 12, border: '1px solid #DED3C4', fontSize: 12 }} 
                      />
                      <Bar dataKey="totalSold" fill="#1F1517" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
