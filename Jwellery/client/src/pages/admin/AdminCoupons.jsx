import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Trash2, Edit2, Tag, AlertTriangle, Search } from 'lucide-react';
import { couponService } from '../../services/otherServices';
import { formatDate, formatPrice, getErrorMessage } from '../../lib/utils';
import { toast } from 'sonner';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function AdminCoupons() {
  const queryClient = useQueryClient();
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState('percentage');
  const [discountValue, setDiscountValue] = useState('');
  const [minimumPurchase, setMinimumPurchase] = useState('');
  const [maxDiscountAmount, setMaxDiscountAmount] = useState('');
  const [startDate, setStartDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [usageLimit, setUsageLimit] = useState('');
  const [perUserLimit, setPerUserLimit] = useState('1');
  const [isActive, setIsActive] = useState(true);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: () => couponService.getAll().then((r) => r.data),
  });

  const coupons = useMemo(() => data?.coupons || [], [data?.coupons]);

  const filteredCoupons = useMemo(() => {
    const now = new Date();
    const q = search.trim().toLowerCase();
    return coupons.filter((c) => {
      const matchesSearch =
        !q ||
        c.code?.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      const isExpired = c.expiryDate && new Date(c.expiryDate) < now;
      if (statusFilter === 'active') return c.isActive !== false && !isExpired;
      if (statusFilter === 'inactive') return c.isActive === false;
      if (statusFilter === 'expired') return isExpired;
      return true;
    });
  }, [coupons, search, statusFilter]);

  const createMutation = useMutation({
    mutationFn: (body) => couponService.create(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      toast.success('Coupon created successfully.');
      resetForm();
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to create coupon.'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, body }) => couponService.update(id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      toast.success('Coupon updated successfully.');
      resetForm();
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to update coupon.'),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (c) => couponService.update(c._id, { isActive: !c.isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      toast.success('Coupon status updated.');
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to update coupon status.'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => couponService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      setDeleteTarget(null);
      toast.success('Coupon removed.');
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to delete coupon.'),
  });

  const resetForm = () => {
    setEditingCoupon(null);
    setCode('');
    setDescription('');
    setDiscountType('percentage');
    setDiscountValue('');
    setMinimumPurchase('');
    setMaxDiscountAmount('');
    setStartDate('');
    setExpiryDate('');
    setUsageLimit('');
    setPerUserLimit('1');
    setIsActive(true);
  };

  const handleEdit = (c) => {
    setEditingCoupon(c);
    setCode(c.code || '');
    setDescription(c.description || '');
    setDiscountType(c.discountType || 'percentage');
    setDiscountValue(c.discountValue ?? '');
    setMinimumPurchase(c.minimumPurchase || '');
    setMaxDiscountAmount(c.maxDiscountAmount || '');
    setStartDate(c.startDate ? c.startDate.split('T')[0] : '');
    setExpiryDate(c.expiryDate ? c.expiryDate.split('T')[0] : '');
    setUsageLimit(c.usageLimit ?? '');
    setPerUserLimit(c.perUserLimit ?? '1');
    setIsActive(c.isActive !== false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericDiscount = Number(discountValue);
    if (!code.trim() || !numericDiscount || numericDiscount <= 0) {
      toast.error('Please enter a valid coupon code and positive discount value.');
      return;
    }
    if (discountType === 'percentage' && numericDiscount > 100) {
      toast.error('Percentage discount cannot exceed 100%.');
      return;
    }
    if (!expiryDate) {
      toast.error('Expiry date is required.');
      return;
    }
    if (startDate && expiryDate && new Date(expiryDate) < new Date(startDate)) {
      toast.error('Expiry date must be on or after start date.');
      return;
    }

    const payload = {
      code: code.toUpperCase().trim(),
      description: description.trim() || undefined,
      discountType,
      discountValue: numericDiscount,
      minimumPurchase: minimumPurchase ? Number(minimumPurchase) : 0,
      maxDiscountAmount: maxDiscountAmount ? Number(maxDiscountAmount) : null,
      startDate: startDate || new Date().toISOString().split('T')[0],
      expiryDate,
      usageLimit: usageLimit ? Number(usageLimit) : null,
      perUserLimit: perUserLimit ? Number(perUserLimit) : 1,
      isActive,
    };

    if (editingCoupon) {
      updateMutation.mutate({ id: editingCoupon._id, body: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  return (
    <>
      <Helmet><title>Coupons — Tarini Admin</title></Helmet>

      <div className="space-y-6 max-w-7xl mx-auto">
        <AdminPageHeader
          title="Coupons & Promotions"
          subtitle="Create discount codes, configure validity windows, and control usage limits."
          badge={`${coupons.length} Coupons`}
          breadcrumbs={[
            { label: 'Dashboard', href: '/admin' },
            { label: 'Coupons' },
          ]}
        />

        {/* 2-Column Layout: Form on Left, List on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form Card */}
          <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 sm:p-6 shadow-xs h-fit">
            <CardHeader className="p-0 mb-4">
              <CardTitle className="font-serif text-lg text-[#24171A] font-normal">
                {editingCoupon ? 'Edit Coupon' : 'Create Coupon'}
              </CardTitle>
              <CardDescription className="text-xs text-[#777078]">
                Configure discount type, order thresholds, and schedule
              </CardDescription>
            </CardHeader>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <Label htmlFor="cpn-code" className="text-xs font-semibold text-[#24171A]">
                  Coupon Code *
                </Label>
                <Input
                  id="cpn-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. WELCOME10"
                  required
                  className="font-mono uppercase text-xs h-9 rounded-xl border-[#EAE3DB] bg-[#FAF8F5]"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="cpn-desc" className="text-xs font-semibold text-[#24171A]">
                  Description
                </Label>
                <Input
                  id="cpn-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional internal note or promo subtitle"
                  className="text-xs h-9 rounded-xl border-[#EAE3DB] bg-[#FAF8F5]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="disc-type" className="text-xs font-semibold text-[#24171A]">
                    Discount Type
                  </Label>
                  <Select value={discountType} onValueChange={setDiscountType}>
                    <SelectTrigger id="disc-type" className="h-9 bg-[#FAF8F5] border-[#EAE3DB]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentage">Percentage (%)</SelectItem>
                      <SelectItem value="fixed">Fixed Amount (₹)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="disc-val" className="text-xs font-semibold text-[#24171A]">
                    Discount Value *
                  </Label>
                  <Input
                    id="disc-val"
                    type="number"
                    min="1"
                    max={discountType === 'percentage' ? '100' : undefined}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    placeholder={discountType === 'percentage' ? '15' : '2500'}
                    required
                    className="text-xs h-9 rounded-xl border-[#EAE3DB] bg-[#FAF8F5]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="min-pur" className="text-xs font-semibold text-[#24171A]">
                    Min Order Amount (₹)
                  </Label>
                  <Input
                    id="min-pur"
                    type="number"
                    min="0"
                    value={minimumPurchase}
                    onChange={(e) => setMinimumPurchase(e.target.value)}
                    placeholder="10000"
                    className="text-xs h-9 rounded-xl border-[#EAE3DB] bg-[#FAF8F5]"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="max-disc" className="text-xs font-semibold text-[#24171A]">
                    Maximum Discount (₹)
                  </Label>
                  <Input
                    id="max-disc"
                    type="number"
                    min="0"
                    value={maxDiscountAmount}
                    onChange={(e) => setMaxDiscountAmount(e.target.value)}
                    placeholder="5000"
                    className="text-xs h-9 rounded-xl border-[#EAE3DB] bg-[#FAF8F5]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="start-date" className="text-xs font-semibold text-[#24171A]">
                    Start Date
                  </Label>
                  <Input
                    id="start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="text-xs h-9 rounded-xl border-[#EAE3DB] bg-[#FAF8F5]"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="exp-date" className="text-xs font-semibold text-[#24171A]">
                    Expiry Date *
                  </Label>
                  <Input
                    id="exp-date"
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    required
                    className="text-xs h-9 rounded-xl border-[#EAE3DB] bg-[#FAF8F5]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="usage-lim" className="text-xs font-semibold text-[#24171A]">
                    Total Usage Limit
                  </Label>
                  <Input
                    id="usage-lim"
                    type="number"
                    min="1"
                    value={usageLimit}
                    onChange={(e) => setUsageLimit(e.target.value)}
                    placeholder="Unlimited"
                    className="text-xs h-9 rounded-xl border-[#EAE3DB] bg-[#FAF8F5]"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="per-user-lim" className="text-xs font-semibold text-[#24171A]">
                    Per-Customer Limit
                  </Label>
                  <Input
                    id="per-user-lim"
                    type="number"
                    min="1"
                    value={perUserLimit}
                    onChange={(e) => setPerUserLimit(e.target.value)}
                    placeholder="1"
                    className="text-xs h-9 rounded-xl border-[#EAE3DB] bg-[#FAF8F5]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="cpn-status" className="text-xs font-semibold text-[#24171A]">
                  Status
                </Label>
                <Select
                  value={isActive ? 'active' : 'inactive'}
                  onValueChange={(val) => setIsActive(val === 'active')}
                >
                  <SelectTrigger id="cpn-status" className="h-9 bg-[#FAF8F5] border-[#EAE3DB]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="flex-1 bg-[#190D10] hover:bg-[#2B161B] text-[#E8D7B5] font-semibold text-xs tracking-wider uppercase h-10 rounded-xl cursor-pointer"
                >
                  {editingCoupon ? 'Save Changes' : '+ Create Coupon'}
                </Button>
                {editingCoupon && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                    className="h-10 text-xs rounded-xl border-[#EAE3DB] cursor-pointer"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </Card>

          {/* Coupons List */}
          <Card className="lg:col-span-2 border border-[#EAE3DB] bg-white rounded-2xl overflow-hidden shadow-xs h-fit">
            <CardHeader className="p-4 sm:p-5 pb-3 border-b border-[#EAE3DB]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <CardTitle className="font-serif text-lg text-[#24171A] font-normal">
                  All Coupons
                </CardTitle>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative w-full sm:w-48">
                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#777078]" />
                    <Input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Filter code..."
                      className="pl-8 h-9 text-xs bg-[#FAF8F5] border-[#EAE3DB] rounded-xl"
                    />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="h-9 w-full sm:w-36 text-xs bg-[#FAF8F5] border-[#EAE3DB] rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                      <SelectItem value="expired">Expired</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="p-6 space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="skeleton h-12 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : filteredCoupons.length === 0 ? (
                <div className="p-12 text-center">
                  <Tag size={36} className="text-[#C69B45]/40 mx-auto mb-2" />
                  <p className="text-sm font-medium text-[#24171A]">No matching coupons</p>
                  <p className="text-xs text-[#777078] mt-1 font-light">
                    Create a coupon on the left or adjust your filters.
                  </p>
                </div>
              ) : (
                <>
                  {/* Mobile Cards */}
                  <div className="md:hidden divide-y divide-[#EAE3DB]">
                    {filteredCoupons.map((c) => {
                      const isExpired = c.expiryDate && new Date(c.expiryDate) < new Date();
                      return (
                        <div key={c._id} className="p-4 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant="gold" className="font-mono text-xs tracking-wider">{c.code}</Badge>
                            <button
                              type="button"
                              onClick={() => toggleActiveMutation.mutate(c)}
                              className="cursor-pointer"
                            >
                              {isExpired ? (
                                <Badge variant="secondary" className="text-[10px]">Expired</Badge>
                              ) : c.isActive !== false ? (
                                <Badge variant="success" className="text-[10px]">Active</Badge>
                              ) : (
                                <Badge variant="destructive" className="text-[10px]">Inactive</Badge>
                              )}
                            </button>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-[#24171A]">
                              {c.discountType === 'percentage'
                                ? `${c.discountValue}% OFF`
                                : `₹${c.discountValue?.toLocaleString()} OFF`}
                            </span>
                            <span className="text-[#777078]">
                              Min: {c.minimumPurchase ? formatPrice(c.minimumPurchase) : 'None'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-[#777078]">
                            <span>Used: {c.usageCount ?? c.usedCount ?? 0} / {c.usageLimit ?? '∞'}</span>
                            <span>
                              {c.startDate ? `${formatDate(c.startDate)} → ` : ''}
                              {c.expiryDate ? formatDate(c.expiryDate) : 'Ongoing'}
                            </span>
                          </div>
                          <div className="flex items-center justify-end gap-1 pt-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => handleEdit(c)}
                              className="text-[#9A742B] hover:bg-[#FAF8F5]"
                            >
                              <Edit2 size={14} />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => setDeleteTarget(c)}
                              className="text-gray-400 hover:text-red-600 hover:bg-red-50"
                            >
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-[#FAF8F5]/80 hover:bg-[#FAF8F5]/80">
                          <TableHead>Code</TableHead>
                          <TableHead>Discount</TableHead>
                          <TableHead>Min Order</TableHead>
                          <TableHead>Usage</TableHead>
                          <TableHead>Validity</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredCoupons.map((c) => {
                          const isExpired = c.expiryDate && new Date(c.expiryDate) < new Date();
                          return (
                            <TableRow key={c._id} className="hover:bg-[#FAF8F5]/60">
                              <TableCell>
                                <Badge variant="gold" className="font-mono text-xs tracking-wider">
                                  {c.code}
                                </Badge>
                                {c.description && (
                                  <p className="text-[10px] text-[#777078] mt-0.5 max-w-[140px] truncate">
                                    {c.description}
                                  </p>
                                )}
                              </TableCell>
                              <TableCell className="font-bold text-xs text-[#24171A] whitespace-nowrap">
                                {c.discountType === 'percentage'
                                  ? `${c.discountValue}% OFF`
                                  : `₹${c.discountValue?.toLocaleString()} OFF`}
                                {c.maxDiscountAmount ? (
                                  <span className="block text-[10px] font-normal text-[#777078]">
                                    Max {formatPrice(c.maxDiscountAmount)}
                                  </span>
                                ) : null}
                              </TableCell>
                              <TableCell className="text-xs text-[#777078] whitespace-nowrap">
                                {c.minimumPurchase ? formatPrice(c.minimumPurchase) : 'None'}
                              </TableCell>
                              <TableCell className="text-xs text-[#24171A] font-medium whitespace-nowrap">
                                {c.usageCount ?? c.usedCount ?? 0} / {c.usageLimit ?? '∞'}
                              </TableCell>
                              <TableCell className="text-[11px] text-[#777078] whitespace-nowrap">
                                {c.startDate && <span className="block">From {formatDate(c.startDate)}</span>}
                                <span>To {c.expiryDate ? formatDate(c.expiryDate) : 'Ongoing'}</span>
                              </TableCell>
                              <TableCell>
                                <button
                                  type="button"
                                  onClick={() => toggleActiveMutation.mutate(c)}
                                  className="cursor-pointer"
                                  title="Toggle active status"
                                >
                                  {isExpired ? (
                                    <Badge variant="secondary" className="text-[10px]">Expired</Badge>
                                  ) : c.isActive !== false ? (
                                    <Badge variant="success" className="text-[10px]">Active</Badge>
                                  ) : (
                                    <Badge variant="destructive" className="text-[10px]">Inactive</Badge>
                                  )}
                                </button>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={() => handleEdit(c)}
                                    className="text-[#9A742B] hover:bg-[#FAF8F5]"
                                  >
                                    <Edit2 size={13} />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={() => setDeleteTarget(c)}
                                    className="text-gray-400 hover:text-red-600 hover:bg-red-50"
                                  >
                                    <Trash2 size={13} />
                                  </Button>
                                </div>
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
        </div>
      </div>

      {/* Delete Coupon Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open && !deleteMutation.isPending) setDeleteTarget(null); }}>
        <DialogContent className="w-[92vw] sm:max-w-md rounded-2xl bg-[#190D10] text-white border-[#C69B45]/20">
          <DialogHeader>
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle size={18} />
              <DialogTitle>Delete Coupon</DialogTitle>
            </div>
            <DialogDescription className="pt-2 text-xs text-[#E8D7B5]/80">
              Permanently delete coupon <span className="font-mono font-semibold text-white">{deleteTarget?.code}</span>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={() => setDeleteTarget(null)}
              className="bg-white/10 border border-white/20 text-white hover:bg-white/20 text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate(deleteTarget._id)}
              className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
            >
              {deleteMutation.isPending ? 'Deleting...' : 'Delete Coupon'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
