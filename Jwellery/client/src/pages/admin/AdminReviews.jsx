import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Star, Check, X, Trash2, ShieldCheck, MessageSquare, AlertTriangle } from 'lucide-react';
import { reviewService } from '../../services/otherServices';
import { formatDate, getErrorMessage } from '../../lib/utils';
import { toast } from 'sonner';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const limit = 10;

  const { data, isLoading } = useQuery({
    queryKey: ['admin-reviews', status, page],
    queryFn: () => reviewService.getAllReviews({ status: status || undefined, page, limit }).then((r) => r.data),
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
        return <Badge variant="warning">Pending Moderation</Badge>;
    }
  };

  return (
    <>
      <Helmet><title>Client Testimonials Moderation — Tarini Admin</title></Helmet>

      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Title */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-2xl sm:text-3xl text-gray-900 font-normal tracking-wide">
              Customer Reviews
            </h1>
            <Badge variant="gold" className="text-[10px]">
              {totalCount} Reviews
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-[#756A63] mt-1">
            Approve or reject customer product reviews.
          </p>
        </div>

        {/* Toolbar Card */}
        <Card className="border border-[#DED3C4]/60 bg-white rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="w-full sm:w-52">
              <Select
                value={status || '__all__'}
                onValueChange={(val) => {
                  setStatus(val === '__all__' ? '' : val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="bg-gray-50/50">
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
        <Card className="border border-[#DED3C4]/60 bg-white rounded-2xl overflow-hidden shadow-xs">
          {isLoading ? (
            <div className="p-8 space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="skeleton h-20 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : reviews.length === 0 ? (
            <div className="p-12 sm:p-16 text-center">
              <MessageSquare size={40} className="text-[#C5A059]/40 mx-auto mb-3" />
              <p className="text-gray-900 font-medium text-sm">No client feedback found</p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-gray-100">
                {reviews.map((r) => (
                  <div key={r._id} className="p-4 sm:p-5 flex flex-col md:flex-row md:items-start justify-between gap-4 hover:bg-amber-50/15 transition-colors">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <Avatar className="w-10 h-10 rounded-full border border-[#DED3C4] flex-shrink-0">
                        <AvatarFallback className="bg-amber-50 text-[#8C6D2D] font-bold text-xs">
                          {r.user?.name?.[0] || 'P'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-gray-900 text-xs">{r.user?.name || 'Customer'}</span>
                          {r.user?.email && <span className="text-[10px] text-[#756A63] font-light">({r.user.email})</span>}
                          <span className="text-[10px] text-gray-300">•</span>
                          <span className="text-xs text-[#8C6D2D] font-medium">
                            {r.product?.name}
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
                              fill={i < r.rating ? "#C5A059" : "none"}
                              className={i < r.rating ? "text-[#C5A059]" : "text-gray-300"}
                            />
                          ))}
                          <span className="text-xs font-semibold text-gray-900 ml-1">{r.title}</span>
                        </div>

                        <p className="text-xs text-[#756A63] font-light leading-relaxed max-w-2xl">
                          "{r.comment}"
                        </p>

                        <p className="text-[10px] text-gray-400 font-light">
                          Submitted on {formatDate(r.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap md:flex-col items-center md:items-end justify-between md:justify-center gap-2 flex-shrink-0">
                      {getStatusBadge(r.status)}
                      <div className="flex items-center gap-1 mt-1">
                        {r.status !== 'approved' && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={updateStatusMutation.isPending}
                            onClick={() => updateStatusMutation.mutate({ id: r._id, status: 'approved' })}
                            className="text-emerald-700 hover:bg-emerald-50 text-xs h-7 px-2"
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
                            className="text-red-700 hover:bg-red-50 text-xs h-7 px-2"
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
                <div className="flex items-center justify-between border-t border-[#DED3C4]/60 px-4 sm:px-6 py-3.5 bg-gray-50/50">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="text-xs"
                  >
                    Previous
                  </Button>
                  <span className="text-xs text-[#756A63] font-medium">
                    Page {page} of {pagination.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="text-xs"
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
        <DialogContent className="w-[92vw] sm:max-w-md rounded-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle size={18} />
              <DialogTitle>Delete Testimonial</DialogTitle>
            </div>
            <DialogDescription className="pt-2 text-xs text-[#D8CCC2]">
              Permanently delete this client testimonial and recalculate product ratings?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="outline" disabled={deleteMutation.isPending} onClick={() => setDeleteTarget(null)} className="border-white/20 text-white hover:bg-white/10 text-xs">
              Cancel
            </Button>
            <Button type="button" disabled={deleteMutation.isPending} onClick={() => deleteMutation.mutate(deleteTarget._id)} className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer">
              {deleteMutation.isPending ? 'Deleting...' : 'Delete Permanently'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
