import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Trash2, Edit2, Upload, Image as ImageIcon, AlertTriangle, Search, Smartphone } from 'lucide-react';
import { bannerService } from '../../services/otherServices';
import { getErrorMessage } from '../../lib/utils';
import { toast } from 'sonner';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export default function AdminBanners() {
  const queryClient = useQueryClient();
  const [editingBanner, setEditingBanner] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [link, setLink] = useState('');
  const [linkText, setLinkText] = useState('');
  const [type, setType] = useState('hero');
  const [position, setPosition] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [filePreview, setFilePreview] = useState('');
  const [mobileFile, setMobileFile] = useState(null);
  const [mobilePreview, setMobilePreview] = useState('');
  const [existingMobileUrl, setExistingMobileUrl] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-banners'],
    queryFn: () => bannerService.getAllAdmin().then((r) => r.data),
  });

  const banners = useMemo(() => data?.banners || [], [data?.banners]);

  const filteredBanners = useMemo(() => {
    const q = search.trim().toLowerCase();
    return banners.filter((b) => {
      const matchesSearch =
        !q ||
        b.title?.toLowerCase().includes(q) ||
        b.subtitle?.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (typeFilter !== 'all' && b.type !== typeFilter) return false;
      if (statusFilter === 'active' && b.isActive === false) return false;
      if (statusFilter === 'inactive' && b.isActive !== false) return false;
      return true;
    });
  }, [banners, search, typeFilter, statusFilter]);

  useEffect(() => {
    return () => {
      if (filePreview) URL.revokeObjectURL(filePreview);
    };
  }, [filePreview]);

  useEffect(() => {
    return () => {
      if (mobilePreview) URL.revokeObjectURL(mobilePreview);
    };
  }, [mobilePreview]);

  const invalidateBanners = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-banners'] });
    queryClient.invalidateQueries({ queryKey: ['banners'] });
  };

  const createMutation = useMutation({
    mutationFn: (formData) => bannerService.create(formData),
    onSuccess: () => {
      invalidateBanners();
      toast.success('Banner created successfully.');
      resetForm();
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to create banner.'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, formData }) => bannerService.update(id, formData),
    onSuccess: () => {
      invalidateBanners();
      toast.success('Banner updated successfully.');
      resetForm();
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to update banner.'),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (b) => bannerService.update(b._id, { isActive: !b.isActive }),
    onSuccess: () => {
      invalidateBanners();
      toast.success('Banner status updated.');
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to update banner status.'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => bannerService.delete(id),
    onSuccess: () => {
      invalidateBanners();
      setDeleteTarget(null);
      toast.success('Banner deleted.');
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to delete banner.'),
  });

  const resetForm = () => {
    setEditingBanner(null);
    setTitle('');
    setSubtitle('');
    setDescription('');
    setLink('');
    setLinkText('');
    setType('hero');
    setPosition(0);
    setIsActive(true);
    setImageUrl('');
    setExistingMobileUrl('');
    if (filePreview) URL.revokeObjectURL(filePreview);
    if (mobilePreview) URL.revokeObjectURL(mobilePreview);
    setImageFile(null);
    setFilePreview('');
    setMobileFile(null);
    setMobilePreview('');
  };

  const handleEdit = (banner) => {
    setEditingBanner(banner);
    setTitle(banner.title || '');
    setSubtitle(banner.subtitle || '');
    setDescription(banner.description || '');
    setLink(banner.link || '');
    setLinkText(banner.linkText || '');
    setType(banner.type || 'hero');
    setPosition(banner.position || 0);
    setIsActive(banner.isActive !== false);
    setImageUrl(banner.image?.url || '');
    setExistingMobileUrl(banner.mobileImage?.url || '');
    if (filePreview) URL.revokeObjectURL(filePreview);
    if (mobilePreview) URL.revokeObjectURL(mobilePreview);
    setImageFile(null);
    setFilePreview('');
    setMobileFile(null);
    setMobilePreview('');
  };

  const validateImageFile = (file) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error('Please upload a JPG, PNG, or WebP image.');
      return false;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      toast.error('Image size must be 5MB or less.');
      return false;
    }
    return true;
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file || !validateImageFile(file)) return;
    if (filePreview) URL.revokeObjectURL(filePreview);
    setImageFile(file);
    setFilePreview(URL.createObjectURL(file));
  };

  const handleMobileFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file || !validateImageFile(file)) return;
    if (mobilePreview) URL.revokeObjectURL(mobilePreview);
    setMobileFile(file);
    setMobilePreview(URL.createObjectURL(file));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Banner title is required.');
      return;
    }
    if (!editingBanner && !imageFile && !imageUrl.trim()) {
      toast.error('Please upload a desktop banner image or provide an image URL.');
      return;
    }

    const fd = new FormData();
    fd.append('title', title.trim());
    if (subtitle.trim()) fd.append('subtitle', subtitle.trim());
    if (description.trim()) fd.append('description', description.trim());
    fd.append('link', link.trim() || '/products');
    fd.append('linkText', linkText.trim() || 'Explore');
    fd.append('type', type);
    fd.append('position', String(Number(position) || 0));
    if (editingBanner) {
      fd.append('isActive', String(isActive));
    }

    if (imageFile) {
      fd.append('image', imageFile);
    } else if (imageUrl.trim()) {
      fd.append('imageUrl', imageUrl.trim());
    }

    if (mobileFile) {
      fd.append('mobileImage', mobileFile);
    }

    if (editingBanner) {
      updateMutation.mutate({ id: editingBanner._id, formData: fd });
    } else {
      createMutation.mutate(fd);
    }
  };

  return (
    <>
      <Helmet><title>Banners — Tarini Admin</title></Helmet>

      <div className="space-y-6 max-w-7xl mx-auto">
        <AdminPageHeader
          title="Banners"
          subtitle="Manage storefront hero banners, promotional highlights, and display order."
          badge={`${banners.length} Banners`}
          breadcrumbs={[
            { label: 'Dashboard', href: '/admin' },
            { label: 'Banners' },
          ]}
        />

        {/* 2-Column: Form on Left, Banners on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form Card */}
          <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 sm:p-6 shadow-xs h-fit">
            <CardHeader className="p-0 mb-4">
              <CardTitle className="font-serif text-lg text-[#24171A] font-normal">
                {editingBanner ? 'Edit Banner' : 'Add New Banner'}
              </CardTitle>
              <CardDescription className="text-xs text-[#777078]">
                Upload desktop and optional mobile images (JPG, PNG, WebP up to 5MB)
              </CardDescription>
            </CardHeader>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <Label htmlFor="ban-title" className="text-xs font-semibold text-[#24171A]">
                  Banner Title *
                </Label>
                <Input
                  id="ban-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Festive Gold Collection"
                  required
                  className="text-xs h-9 rounded-xl border-[#EAE3DB] bg-[#FAF8F5]"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ban-sub" className="text-xs font-semibold text-[#24171A]">
                  Subtitle
                </Label>
                <Input
                  id="ban-sub"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="e.g. Handcrafted 22K Hallmarked Gold"
                  className="text-xs h-9 rounded-xl border-[#EAE3DB] bg-[#FAF8F5]"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ban-desc" className="text-xs font-semibold text-[#24171A]">
                  Description
                </Label>
                <textarea
                  id="ban-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short banner copy..."
                  rows={2}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#EAE3DB] rounded-xl text-xs text-[#24171A] outline-none focus:border-[#C69B45] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="ban-type" className="text-xs font-semibold text-[#24171A]">
                    Placement
                  </Label>
                  <Select value={type} onValueChange={setType}>
                    <SelectTrigger id="ban-type" className="h-9 bg-[#FAF8F5] border-[#EAE3DB]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hero">Hero Banner</SelectItem>
                      <SelectItem value="offer">Promotional Offer</SelectItem>
                      <SelectItem value="category">Category Highlight</SelectItem>
                      <SelectItem value="popup">Popup Banner</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="ban-pos" className="text-xs font-semibold text-[#24171A]">
                    Display Order
                  </Label>
                  <Input
                    id="ban-pos"
                    type="number"
                    min="0"
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    className="text-xs h-9 rounded-xl border-[#EAE3DB] bg-[#FAF8F5]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="ban-link-text" className="text-xs font-semibold text-[#24171A]">
                    Button Label
                  </Label>
                  <Input
                    id="ban-link-text"
                    value={linkText}
                    onChange={(e) => setLinkText(e.target.value)}
                    placeholder="Explore Collection"
                    className="text-xs h-9 rounded-xl border-[#EAE3DB] bg-[#FAF8F5]"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="ban-link" className="text-xs font-semibold text-[#24171A]">
                    Redirect URL
                  </Label>
                  <Input
                    id="ban-link"
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                    placeholder="/products"
                    className="text-xs h-9 rounded-xl border-[#EAE3DB] bg-[#FAF8F5]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="ban-img" className="text-xs font-semibold text-[#24171A]">
                  Desktop Image URL
                </Label>
                <Input
                  id="ban-img"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="text-xs h-9 rounded-xl border-[#EAE3DB] bg-[#FAF8F5]"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ban-file" className="text-xs font-semibold text-[#24171A] flex items-center gap-1.5">
                  <Upload size={13} className="text-[#C69B45]" /> Upload Desktop Image
                </Label>
                <input
                  id="ban-file"
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="w-full text-xs text-[#777078] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#190D10] file:text-[#E8D7B5] cursor-pointer"
                />
              </div>

              {(filePreview || imageUrl) && (
                <div className="w-full h-28 rounded-xl overflow-hidden border border-[#EAE3DB] bg-[#FAF8F5]">
                  <img src={filePreview || imageUrl} alt="Desktop Banner Preview" className="w-full h-full object-cover" />
                </div>
              )}

              <div className="space-y-1 pt-1">
                <Label htmlFor="ban-mobile-file" className="text-xs font-semibold text-[#24171A] flex items-center gap-1.5">
                  <Smartphone size={13} className="text-[#C69B45]" /> Mobile Image (Optional)
                </Label>
                <input
                  id="ban-mobile-file"
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={handleMobileFileChange}
                  className="w-full text-xs text-[#777078] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#FAF8F5] file:border file:border-[#EAE3DB] file:text-[#24171A] cursor-pointer"
                />
              </div>

              {(mobilePreview || existingMobileUrl) && (
                <div className="w-32 h-24 rounded-xl overflow-hidden border border-[#EAE3DB] bg-[#FAF8F5]">
                  <img src={mobilePreview || existingMobileUrl} alt="Mobile Banner Preview" className="w-full h-full object-cover" />
                </div>
              )}

              {editingBanner && (
                <div className="space-y-1">
                  <Label htmlFor="ban-status" className="text-xs font-semibold text-[#24171A]">
                    Status
                  </Label>
                  <Select
                    value={isActive ? 'active' : 'inactive'}
                    onValueChange={(val) => setIsActive(val === 'active')}
                  >
                    <SelectTrigger id="ban-status" className="h-9 bg-[#FAF8F5] border-[#EAE3DB]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="flex-1 bg-[#190D10] hover:bg-[#2B161B] text-[#E8D7B5] font-semibold text-xs tracking-wider uppercase h-10 rounded-xl cursor-pointer"
                >
                  {editingBanner ? 'Save Changes' : '+ Add Banner'}
                </Button>
                {editingBanner && (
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

          {/* Existing Banners Showcase on Right */}
          <div className="lg:col-span-2 space-y-4">
            {/* Search & Filters */}
            <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 shadow-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#777078]" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search banners..."
                    className="pl-8 h-9 text-xs bg-[#FAF8F5] border-[#EAE3DB] rounded-xl"
                  />
                </div>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="h-9 text-xs bg-[#FAF8F5] border-[#EAE3DB] rounded-xl">
                    <SelectValue placeholder="All Placements" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Placements</SelectItem>
                    <SelectItem value="hero">Hero Banner</SelectItem>
                    <SelectItem value="offer">Promotional Offer</SelectItem>
                    <SelectItem value="category">Category Highlight</SelectItem>
                    <SelectItem value="popup">Popup Banner</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-9 text-xs bg-[#FAF8F5] border-[#EAE3DB] rounded-xl">
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </Card>

            {isLoading ? (
              <div className="space-y-4">
                {[...Array(2)].map((_, i) => (
                  <div key={i} className="skeleton h-36 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : filteredBanners.length === 0 ? (
              <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-12 text-center shadow-xs">
                <ImageIcon size={36} className="text-[#C69B45]/40 mx-auto mb-2" />
                <p className="text-sm font-medium text-[#24171A]">No banners match your criteria</p>
                <p className="text-xs text-[#777078] mt-1 font-light">
                  Add a new storefront banner on the left or adjust filters.
                </p>
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredBanners.map((b) => (
                  <Card
                    key={b._id}
                    className="border border-[#EAE3DB] bg-white rounded-2xl overflow-hidden shadow-xs hover:border-[#C69B45]/60 transition-all flex flex-col md:flex-row"
                  >
                    <div className="relative md:w-56 h-40 md:h-auto overflow-hidden bg-[#FAF8F5] shrink-0">
                      <img
                        src={b.image?.url}
                        alt={b.title}
                        className="w-full h-full object-cover"
                      />
                      {b.mobileImage?.url && (
                        <span className="absolute bottom-2 right-2 bg-[#190D10]/85 text-[#E8D7B5] text-[9px] px-2 py-0.5 rounded-full flex items-center gap-1">
                          <Smartphone size={10} /> Mobile ready
                        </span>
                      )}
                    </div>
                    <CardContent className="p-4 sm:p-5 flex-1 flex flex-col justify-between min-w-0">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <Badge variant="gold" className="text-[9px] uppercase">
                            {b.type || 'hero'}
                          </Badge>
                          <button
                            type="button"
                            onClick={() => toggleActiveMutation.mutate(b)}
                            className="cursor-pointer"
                            title="Toggle active status"
                          >
                            {b.isActive !== false ? (
                              <Badge variant="success" className="text-[9px]">Active</Badge>
                            ) : (
                              <Badge variant="destructive" className="text-[9px]">Inactive</Badge>
                            )}
                          </button>
                          <span className="text-[10px] text-[#777078] font-mono">Order: {b.position ?? 0}</span>
                          <span className="text-[10px] text-[#777078] font-mono truncate">
                            {b.link || '/products'}
                          </span>
                        </div>
                        <h3 className="font-serif text-lg font-normal text-[#24171A]">{b.title}</h3>
                        {b.subtitle && <p className="text-xs text-[#9A742B] font-medium">{b.subtitle}</p>}
                        {b.description && (
                          <p className="text-xs text-[#777078] mt-1 font-light line-clamp-2">{b.description}</p>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-3 mt-3 border-t border-[#EAE3DB]">
                        <span className="text-xs font-semibold text-[#24171A] truncate">
                          Button: &ldquo;{b.linkText || 'Explore'}&rdquo;
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => handleEdit(b)}
                            className="text-[#9A742B] hover:bg-[#FAF8F5]"
                            title="Edit banner"
                          >
                            <Edit2 size={13} />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setDeleteTarget(b)}
                            className="text-gray-400 hover:text-red-600 hover:bg-red-50"
                            title="Delete banner"
                          >
                            <Trash2 size={13} />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Banner Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open && !deleteMutation.isPending) setDeleteTarget(null); }}>
        <DialogContent className="w-[92vw] sm:max-w-md rounded-2xl bg-[#190D10] text-white border-[#C69B45]/20">
          <DialogHeader>
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle size={18} />
              <DialogTitle>Delete Banner</DialogTitle>
            </div>
            <DialogDescription className="pt-2 text-xs text-[#E8D7B5]/80">
              Permanently delete banner <span className="font-semibold text-white">&ldquo;{deleteTarget?.title}&rdquo;</span>?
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
              {deleteMutation.isPending ? 'Deleting...' : 'Delete Banner'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
