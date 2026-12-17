import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Star, Check, X, Trash2, ShieldCheck, MessageSquare, AlertTriangle, Search } from 'lucide-react';
import { reviewService } from '../../services/otherServices';
import { formatDate, getErrorMessage } from '../../lib/utils';
import { toast } from 'sonner';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function AdminReviews() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const limit = 10;

  const { data, isLoading } = useQuery({
    queryKey: ['admin-reviews', status, search, page],
    queryFn: () =>
      reviewService
        .getAllReviews({
          status: status || undefined,
          search: search.trim() || undefined,
          page,
          limit,
        })
        .then((r) => r.data),
    keepPreviousData: true,
  });

  const invalidateReviews = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
    queryClient.invalidateQueries({ queryKey: ['reviews'] });
    queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
  };

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status: nextStatus }) => reviewService.updateStatus(id, { status: nextStatus }),
    onSuccess: (res) => {
      invalidateReviews();
      toast.success(res?.data?.message || 'Review status updated.');
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to update review status.'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => reviewService.delete(id),
    onSuccess: () => {
      invalidateReviews();
      setDeleteTarget(null);
      toast.success('Review deleted.');
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to delete review.'),
  });

  const reviews = data?.reviews || [];
  const pagination = data?.pagination || {};
  const totalCount = pagination.total ?? reviews.length;

  const getStatusBadge = (rStatus) => {
    switch (rStatus?.toLowerCase()) {
      case 'approved':
        return <Badge variant="success">Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="warning">Pending</Badge>;
    }
  };

  return (
    <>
      <Helmet><title>Reviews — Tarini Admin</title></Helmet>

      <div className="space-y-6 max-w-7xl mx-auto">
        <AdminPageHeader
          title="Customer Reviews"
          subtitle="Approve, reject, or moderate customer reviews across all jewellery products."
          badge={`${totalCount} Reviews`}
          breadcrumbs={[
            { label: 'Dashboard', href: '/admin' },
            { label: 'Reviews' },
          ]}
        />

        {/* Toolbar Card */}
        <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 shadow-xs">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative w-full sm:max-w-md">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#777078]" />
              <Input
                type="text"
                placeholder="Search reviews by title or comment..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-9 h-10 bg-[#FAF8F5] border-[#EAE3DB] text-xs text-[#24171A] rounded-xl focus-visible:ring-[#C69B45]"
              />
            </div>

            <div className="w-full sm:w-52">
              <Select
                value={status || '__all__'}
                onValueChange={(val) => {
                  setStatus(val === '__all__' ? '' : val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-10 bg-[#FAF8F5] border-[#EAE3DB] text-xs rounded-xl">
                  <SelectValue placeholder="All Reviews" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All Reviews</SelectItem>
                  <SelectItem value="pending">Pending Review</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        {/* Reviews List */}
        <Card className="border border-[#EAE3DB] bg-white rounded-2xl overflow-hidden shadow-xs">
          {isLoading ? (
            <div className="p-8 space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="skeleton h-20 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : reviews.length === 0 ? (
            <div className="p-12 sm:p-16 text-center">
              <MessageSquare size={40} className="text-[#C69B45]/40 mx-auto mb-3" />
              <p className="text-[#24171A] font-medium text-sm">No reviews found</p>
              <p className="text-xs text-[#777078] mt-1 font-light">
                Try adjusting your search query or status filter.
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-[#EAE3DB]">
                {reviews.map((r) => (
                  <div
                    key={r._id}
                    className="p-4 sm:p-5 flex flex-col md:flex-row md:items-start justify-between gap-4 hover:bg-[#FAF8F5]/60 transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <Avatar className="w-10 h-10 rounded-full border border-[#EAE3DB] shrink-0">
                        <AvatarFallback className="bg-[#190D10] text-[#E8D7B5] font-bold text-xs">
                          {r.user?.name?.[0]?.toUpperCase() || 'C'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#24171A] text-xs">
                            {r.user?.name || 'Customer'}
                          </span>
                          {r.user?.email && (
                            <span className="text-[11px] text-[#777078] font-light">({r.user.email})</span>
                          )}
                          <span className="text-[10px] text-[#EAE3DB]">•</span>
                          <span className="text-xs text-[#9A742B] font-medium">
                            {r.product?.name || 'Product'}
                          </span>
                          {r.isVerifiedPurchase && (
                            <Badge variant="gold" className="text-[9px] gap-1 px-1.5 py-0">
                              <ShieldCheck size={10} /> Verified Buyer
                            </Badge>
                          )}
                        </div>

                        {/* Stars */}
                        <div className="flex items-center gap-1 flex-wrap">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              size={12}
                              fill={i < r.rating ? '#C69B45' : 'none'}
                              className={i < r.rating ? 'text-[#C69B45]' : 'text-gray-300'}
                            />
                          ))}
                          {r.title && (
                            <span className="text-xs font-semibold text-[#24171A] ml-1">{r.title}</span>
                          )}
                        </div>

                        <p className="text-xs text-[#24171A]/85 leading-relaxed max-w-2xl">
                          &ldquo;{r.comment}&rdquo;
                        </p>

                        <p className="text-[11px] text-[#777078] font-light">
                          Submitted on {formatDate(r.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap md:flex-col items-center md:items-end justify-between md:justify-center gap-2 shrink-0">
                      {getStatusBadge(r.status)}
                      <div className="flex items-center gap-1 mt-1">
                        {r.status !== 'approved' && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={updateStatusMutation.isPending}
                            onClick={() => updateStatusMutation.mutate({ id: r._id, status: 'approved' })}
                            className="text-emerald-700 hover:bg-emerald-50 text-xs h-8 px-2.5"
                          >
                            <Check size={13} className="mr-1" /> Approve
                          </Button>
                        )}
                        {r.status !== 'rejected' && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={updateStatusMutation.isPending}
                            onClick={() => updateStatusMutation.mutate({ id: r._id, status: 'rejected' })}
                            className="text-red-700 hover:bg-red-50 text-xs h-8 px-2.5"
                          >
                            <X size={13} className="mr-1" /> Reject
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setDeleteTarget(r)}
                          className="text-gray-400 hover:text-red-600 hover:bg-red-50"
                          title="Delete permanently"
                        >
                          <Trash2 size={13} />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-[#EAE3DB] px-4 sm:px-6 py-3.5 bg-[#FAF8F5]/60">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="text-xs border-[#EAE3DB]"
                  >
                    Previous
                  </Button>
                  <span className="text-xs text-[#777078] font-medium">
                    Page {page} of {pagination.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="text-xs border-[#EAE3DB]"
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      {/* Delete Review Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open && !deleteMutation.isPending) setDeleteTarget(null); }}>
        <DialogContent className="w-[92vw] sm:max-w-md rounded-2xl bg-[#190D10] text-white border-[#C69B45]/20">
          <DialogHeader>
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle size={18} />
              <DialogTitle>Delete Review</DialogTitle>
            </div>
            <DialogDescription className="pt-2 text-xs text-[#E8D7B5]/80">
              Permanently delete this customer review and recalculate product ratings?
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
              {deleteMutation.isPending ? 'Deleting...' : 'Delete Permanently'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
