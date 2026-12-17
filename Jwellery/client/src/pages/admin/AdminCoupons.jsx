import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Trash2, Edit2, Tag, AlertTriangle } from 'lucide-react';
import { couponService } from '../../services/otherServices';
import { formatDate, formatPrice, getErrorMessage } from '../../lib/utils';
import { toast } from 'sonner';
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
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState('percentage');
  const [discountValue, setDiscountValue] = useState('');
  const [minimumPurchase, setMinimumPurchase] = useState('');
  const [maxDiscountAmount, setMaxDiscountAmount] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [usageLimit, setUsageLimit] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: () => couponService.getAll().then((r) => r.data),
  });

  const coupons = data?.coupons || [];

  const createMutation = useMutation({
    mutationFn: (body) => couponService.create(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      toast.success('Promotional code created successfully.');
      resetForm();
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to create coupon.'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, body }) => couponService.update(id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      toast.success('Promotional code updated.');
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
    setDiscountType('percentage');
    setDiscountValue('');
    setMinimumPurchase('');
    setMaxDiscountAmount('');
    setExpiryDate('');
    setUsageLimit('');
  };

  const handleEdit = (c) => {
    setEditingCoupon(c);
    setCode(c.code);
    setDiscountType(c.discountType);
    setDiscountValue(c.discountValue);
    setMinimumPurchase(c.minimumPurchase || '');
    setMaxDiscountAmount(c.maxDiscountAmount || '');
    setExpiryDate(c.expiryDate ? c.expiryDate.split('T')[0] : '');
    setUsageLimit(c.usageLimit ?? '');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!code.trim() || !discountValue) {
      toast.error('Code and discount value are required');
      return;
    }

    const payload = {
      code: code.toUpperCase().trim(),
      discountType,
      discountValue: Number(discountValue),
      minimumPurchase: minimumPurchase ? Number(minimumPurchase) : 0,
      maxDiscountAmount: maxDiscountAmount ? Number(maxDiscountAmount) : null,
      expiryDate: expiryDate || '2026-12-31',
      usageLimit: usageLimit ? Number(usageLimit) : null,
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
        {/* Title */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-2xl sm:text-3xl text-gray-900 font-light tracking-wide">
              Privilege Codes & Special Concessions
            </h1>
            <Badge variant="gold" className="text-[10px]">
              {coupons.length} Vouchers
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-[#756A63] mt-1 font-light">
            Issue bridal gift vouchers, seasonal privileges, and high-jewellery promotions.
          </p>
        </div>

        {/* 2-Column: Form on Left, List/Table on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form Card */}
          <Card className="border border-[#DED3C4]/60 bg-white rounded-2xl p-4 sm:p-6 shadow-xs h-fit">
            <CardHeader className="p-0 mb-4">
              <CardTitle className="font-serif text-lg text-gray-900 font-normal">
                {editingCoupon ? 'Edit Coupon' : 'Create Coupon'}
              </CardTitle>
              <CardDescription className="text-xs text-[#756A63]">
                Set concession percentages or flat rate deductions
              </CardDescription>
            </CardHeader>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <Label htmlFor="cpn-code" className="text-xs font-semibold text-gray-800">
                  Promotional Code *
                </Label>
                <Input
                  id="cpn-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. ROYALWEDDING25"
                  required
                  className="font-mono uppercase text-xs h-9 rounded-xl border-[#DED3C4]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="disc-type" className="text-xs font-semibold text-gray-800">
                    Type
                  </Label>
                  <Select value={discountType} onValueChange={setDiscountType}>
                    <SelectTrigger id="disc-type" className="h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentage">Percentage (%)</SelectItem>
                      <SelectItem value="fixed">Flat Amount (₹)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="disc-val" className="text-xs font-semibold text-gray-800">
                    Value *
                  </Label>
                  <Input
                    id="disc-val"
                    type="number"
                    min="1"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    placeholder={discountType === 'percentage' ? '15' : '5000'}
                    required
                    className="text-xs h-9 rounded-xl border-[#DED3C4]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="min-pur" className="text-xs font-semibold text-gray-800">
                    Min Acquisition (₹)
                  </Label>
                  <Input
                    id="min-pur"
                    type="number"
                    min="0"
                    value={minimumPurchase}
                    onChange={(e) => setMinimumPurchase(e.target.value)}
                    placeholder="50000"
                    className="text-xs h-9 rounded-xl border-[#DED3C4]"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="max-disc" className="text-xs font-semibold text-gray-800">
                    Max Deduction (₹)
                  </Label>
                  <Input
                    id="max-disc"
                    type="number"
                    min="0"
                    value={maxDiscountAmount}
                    onChange={(e) => setMaxDiscountAmount(e.target.value)}
                    placeholder="15000"
                    className="text-xs h-9 rounded-xl border-[#DED3C4]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="exp-date" className="text-xs font-semibold text-gray-800">
                    Expiry Date
                  </Label>
                  <Input
                    id="exp-date"
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="text-xs h-9 rounded-xl border-[#DED3C4]"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="usage-lim" className="text-xs font-semibold text-gray-800">
                    Usage Limit
                  </Label>
                  <Input
                    id="usage-lim"
                    type="number"
                    min="1"
                    value={usageLimit}
                    onChange={(e) => setUsageLimit(e.target.value)}
                    placeholder="Unlimited"
                    className="text-xs h-9 rounded-xl border-[#DED3C4]"
                  />
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="flex-1 bg-[#1F1517] hover:bg-[#2B0E14] text-[#C5A059] font-semibold text-xs tracking-wider uppercase h-10 rounded-xl cursor-pointer"
                >
                  {editingCoupon ? 'Save Changes' : '+ Issue Voucher'}
                </Button>
                {editingCoupon && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                    className="h-10 text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </Card>

          {/* Existing Coupons */}
          <Card className="lg:col-span-2 border border-[#DED3C4]/60 bg-white rounded-2xl overflow-hidden shadow-xs h-fit">
            <CardHeader className="p-4 sm:p-5 pb-3 border-b border-gray-100">
              <CardTitle className="font-serif text-lg text-gray-900 font-normal">
                Active Coupons
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="p-6 space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="skeleton h-12 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : coupons.length === 0 ? (
                <div className="p-12 text-center">
                  <Tag size={36} className="text-[#C5A059]/40 mx-auto mb-2" />
                  <p className="text-sm font-medium text-gray-900">No promotional vouchers issued</p>
                  <p className="text-xs text-[#756A63] mt-1 font-light">Create a coupon code on the left to offer checkout privileges.</p>
                </div>
              ) : (
                <>
                  {/* Mobile Cards */}
                  <div className="md:hidden divide-y divide-[#DED3C4]/50">
                    {coupons.map((c) => (
                      <div key={c._id} className="p-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="gold" className="font-mono text-xs tracking-wider">{c.code}</Badge>
                          <button
                            type="button"
                            onClick={() => toggleActiveMutation.mutate(c)}
                            className="cursor-pointer"
                          >
                            {c.isActive !== false ? (
                              <Badge variant="success" className="text-[10px]">Active</Badge>
                            ) : (
                              <Badge variant="destructive" className="text-[10px]">Disabled</Badge>
                            )}
                          </button>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-gray-900">
                            {c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `₹${c.discountValue?.toLocaleString()} OFF`}
                          </span>
                          <span className="text-[#756A63]">
                            Min: {c.minimumPurchase ? formatPrice(c.minimumPurchase) : 'None'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-[#756A63]">
                          <span>Used: {c.usageCount ?? c.usedCount ?? 0} / {c.usageLimit ?? '∞'}</span>
                          <span>Expires: {c.expiryDate ? formatDate(c.expiryDate) : 'Ongoing'}</span>
                        </div>
                        <div className="flex items-center justify-end gap-1 pt-1">
                          <Button type="button" variant="ghost" size="icon-sm" onClick={() => handleEdit(c)} className="text-[#8C6D2D] hover:bg-amber-50">
                            <Edit2 size={14} />
                          </Button>
                          <Button type="button" variant="ghost" size="icon-sm" onClick={() => setDeleteTarget(c)} className="text-gray-400 hover:text-red-600 hover:bg-red-50">
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Code</TableHead>
                          <TableHead>Concession</TableHead>
                          <TableHead>Min Spend</TableHead>
                          <TableHead>Redeemed</TableHead>
                          <TableHead>Validity</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {coupons.map((c) => (
                          <TableRow key={c._id} className="hover:bg-amber-50/20">
                            <TableCell>
                              <Badge variant="gold" className="font-mono text-xs tracking-wider">
                                {c.code}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-bold text-xs text-gray-900">
                              {c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `₹${c.discountValue?.toLocaleString()} OFF`}
                            </TableCell>
                            <TableCell className="text-xs text-[#756A63]">
                              {c.minimumPurchase ? formatPrice(c.minimumPurchase) : 'No Minimum'}
                            </TableCell>
                            <TableCell className="text-xs text-gray-700 font-medium">
                              {c.usageCount ?? c.usedCount ?? 0} / {c.usageLimit ?? '∞'}
                            </TableCell>
                            <TableCell className="text-xs text-[#756A63]">
                              {c.expiryDate ? formatDate(c.expiryDate) : 'Ongoing'}
                            </TableCell>
                            <TableCell>
                              <button
                                type="button"
                                onClick={() => toggleActiveMutation.mutate(c)}
                                className="cursor-pointer"
                              >
                                {c.isActive !== false ? (
                                  <Badge variant="success" className="text-[10px]">Active</Badge>
                                ) : (
                                  <Badge variant="destructive" className="text-[10px]">Disabled</Badge>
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
                                  className="text-[#8C6D2D] hover:bg-amber-50"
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
                        ))}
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
        <DialogContent className="w-[92vw] sm:max-w-md rounded-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle size={18} />
              <DialogTitle>Delete Coupon</DialogTitle>
            </div>
            <DialogDescription className="pt-2 text-xs text-[#D8CCC2]">
              Permanently delete voucher <span className="font-mono font-semibold text-[#F3E7C4]">{deleteTarget?.code}</span>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="outline" disabled={deleteMutation.isPending} onClick={() => setDeleteTarget(null)} className="border-white/20 text-white hover:bg-white/10 text-xs">
              Cancel
            </Button>
            <Button type="button" disabled={deleteMutation.isPending} onClick={() => deleteMutation.mutate(deleteTarget._id)} className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer">
              {deleteMutation.isPending ? 'Deleting...' : 'Delete Voucher'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
