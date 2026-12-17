import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Trash2, Edit2, Upload, Image as ImageIcon, AlertTriangle } from 'lucide-react';
import { bannerService } from '../../services/otherServices';
import { getErrorMessage } from '../../lib/utils';
import { toast } from 'sonner';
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

export default function AdminBanners() {
  const queryClient = useQueryClient();
  const [editingBanner, setEditingBanner] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [link, setLink] = useState('');
  const [linkText, setLinkText] = useState('');
  const [type, setType] = useState('hero');
  const [position, setPosition] = useState(0);
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [filePreview, setFilePreview] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-banners'],
    queryFn: () => bannerService.getAllAdmin().then((r) => r.data),
  });

  const banners = data?.banners || [];

  useEffect(() => {
    return () => {
      if (filePreview) URL.revokeObjectURL(filePreview);
    };
  }, [filePreview]);

  const invalidateBanners = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-banners'] });
    queryClient.invalidateQueries({ queryKey: ['banners'] });
  };

  const createMutation = useMutation({
    mutationFn: (formData) => bannerService.create(formData),
    onSuccess: () => {
      invalidateBanners();
      toast.success('Campaign banner created successfully.');
      resetForm();
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to create banner.'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, formData }) => bannerService.update(id, formData),
    onSuccess: () => {
      invalidateBanners();
      toast.success('Banner updated.');
      resetForm();
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to update banner.'),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (b) => bannerService.update(b._id, { isActive: !b.isActive }),
    onSuccess: () => {
      invalidateBanners();
      toast.success('Banner visibility updated.');
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to update banner visibility.'),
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
    setImageUrl('');
    if (filePreview) URL.revokeObjectURL(filePreview);
    setImageFile(null);
    setFilePreview('');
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
    setImageUrl(banner.image?.url || '');
    if (filePreview) URL.revokeObjectURL(filePreview);
    setImageFile(null);
    setFilePreview('');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (filePreview) URL.revokeObjectURL(filePreview);
    setImageFile(file);
    setFilePreview(URL.createObjectURL(file));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Banner title is required');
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

    if (imageFile) {
      fd.append('image', imageFile);
    } else {
      fd.append(
        'imageUrl',
        imageUrl.trim() || 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&q=80&w=1400'
      );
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
        {/* Title */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-2xl sm:text-3xl text-gray-900 font-light tracking-wide">
              Editorial Campaigns & Lookbook Banners
            </h1>
            <Badge variant="gold" className="text-[10px]">
              {banners.length} Campaigns
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-[#756A63] mt-1 font-light">
            Manage storefront hero slides, editorial spotlights, and promotional showcases.
          </p>
        </div>

        {/* 2-Column: Form on Left, Banners on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form Card */}
          <Card className="border border-[#DED3C4]/60 bg-white rounded-2xl p-4 sm:p-6 shadow-xs h-fit">
            <CardHeader className="p-0 mb-4">
              <CardTitle className="font-serif text-lg text-gray-900 font-normal">
                {editingBanner ? 'Edit Campaign Banner' : 'Create Campaign Banner'}
              </CardTitle>
              <CardDescription className="text-xs text-[#756A63]">
                Upload high-resolution photography and call-to-actions
              </CardDescription>
            </CardHeader>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <Label htmlFor="ban-title" className="text-xs font-semibold text-gray-800">
                  Headline Title *
                </Label>
                <Input
                  id="ban-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Festive Gold Collection"
                  required
                  className="text-xs h-9 rounded-xl border-[#DED3C4]"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ban-sub" className="text-xs font-semibold text-gray-800">
                  Subtitle
                </Label>
                <Input
                  id="ban-sub"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="e.g. Rare Solitaires & Heritage Kundan"
                  className="text-xs h-9 rounded-xl border-[#DED3C4]"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ban-desc" className="text-xs font-semibold text-gray-800">
                  Description
                </Label>
                <textarea
                  id="ban-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short editorial copy..."
                  rows={2}
                  className="w-full p-2.5 bg-white border border-[#DED3C4] rounded-xl text-xs outline-none focus:border-[#C5A059] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="ban-type" className="text-xs font-semibold text-gray-800">
                    Banner Placement
                  </Label>
                  <Select value={type} onValueChange={setType}>
                    <SelectTrigger id="ban-type" className="h-9">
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
                  <Label htmlFor="ban-pos" className="text-xs font-semibold text-gray-800">
                    Sort Position
                  </Label>
                  <Input
                    id="ban-pos"
                    type="number"
                    min="0"
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    className="text-xs h-9 rounded-xl border-[#DED3C4]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="ban-link-text" className="text-xs font-semibold text-gray-800">
                    Button Label
                  </Label>
                  <Input
                    id="ban-link-text"
                    value={linkText}
                    onChange={(e) => setLinkText(e.target.value)}
                    placeholder="Explore Collection"
                    className="text-xs h-9 rounded-xl border-[#DED3C4]"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="ban-link" className="text-xs font-semibold text-gray-800">
                    Destination Link
                  </Label>
                  <Input
                    id="ban-link"
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                    placeholder="/collections"
                    className="text-xs h-9 rounded-xl border-[#DED3C4]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="ban-img" className="text-xs font-semibold text-gray-800">
                  Photography URL
                </Label>
                <Input
                  id="ban-img"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="text-xs h-9 rounded-xl border-[#DED3C4]"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ban-file" className="text-xs font-semibold text-gray-800 flex items-center gap-1.5">
                  <Upload size={13} className="text-[#8C6D2D]" /> Or Upload Banner Image
                </Label>
                <input
                  id="ban-file"
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="w-full text-xs text-[#756A63] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#1F1517] file:text-[#C5A059] cursor-pointer"
                />
              </div>

              {(filePreview || imageUrl) && (
                <div className="w-full h-28 rounded-xl overflow-hidden border border-[#DED3C4]">
                  <img src={filePreview || imageUrl} alt="Banner Preview" className="w-full h-full object-cover" />
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="flex-1 bg-[#1F1517] hover:bg-[#2B0E14] text-[#C5A059] font-semibold text-xs tracking-wider uppercase h-10 rounded-xl cursor-pointer"
                >
                  {editingBanner ? 'Save Changes' : '+ Publish Banner'}
                </Button>
                {editingBanner && (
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

          {/* Existing Banners Showcase on Right */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="font-serif text-lg text-gray-900 font-normal">Active Showcases</h2>
            {isLoading ? (
              <div className="space-y-4">
                {[...Array(2)].map((_, i) => (
                  <div key={i} className="skeleton h-36 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : banners.length === 0 ? (
              <Card className="border border-[#DED3C4]/60 bg-white rounded-2xl p-12 text-center">
                <ImageIcon size={36} className="text-[#C5A059]/40 mx-auto mb-2" />
                <p className="text-sm font-medium text-gray-900">No campaign banners published</p>
              </Card>
            ) : (
              <div className="space-y-4">
                {banners.map((b) => (
                  <Card key={b._id} className="border border-[#DED3C4]/60 bg-white rounded-2xl overflow-hidden shadow-xs hover:border-[#C5A059]/60 transition-all flex flex-col md:flex-row">
                    <div className="relative md:w-56 h-40 md:h-auto overflow-hidden bg-gray-100 flex-shrink-0">
                      <img
                        src={b.image?.url || 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&q=80&w=1000'}
                        alt={b.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <CardContent className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <Badge variant="gold" className="text-[9px] uppercase">
                            {b.type || 'Hero'}
                          </Badge>
                          <button type="button" onClick={() => toggleActiveMutation.mutate(b)} className="cursor-pointer">
                            {b.isActive !== false ? (
                              <Badge variant="success" className="text-[9px]">Active</Badge>
                            ) : (
                              <Badge variant="destructive" className="text-[9px]">Hidden</Badge>
                            )}
                          </button>
                          <span className="text-[10px] text-gray-400 font-mono truncate">Link: {b.link || '/products'}</span>
                        </div>
                        <h3 className="font-serif text-lg font-light text-gray-900">{b.title}</h3>
                        {b.subtitle && <p className="text-xs text-[#8C6D2D] font-medium">{b.subtitle}</p>}
                        {b.description && <p className="text-xs text-[#756A63] mt-1 font-light line-clamp-2">{b.description}</p>}
                      </div>

                      <div className="flex items-center justify-between pt-3 mt-3 border-t border-gray-100">
                        <span className="text-xs font-semibold text-gray-700 truncate">CTA: "{b.linkText || 'Explore'}"</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => handleEdit(b)}
                            className="text-[#8C6D2D] hover:bg-amber-50"
                          >
                            <Edit2 size={13} />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setDeleteTarget(b)}
                            className="text-gray-400 hover:text-red-600 hover:bg-red-50"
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
        <DialogContent className="w-[92vw] sm:max-w-md rounded-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle size={18} />
              <DialogTitle>Delete Campaign Banner</DialogTitle>
            </div>
            <DialogDescription className="pt-2 text-xs text-[#D8CCC2]">
              Permanently delete <span className="font-semibold text-[#F3E7C4]">"{deleteTarget?.title}"</span>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="outline" disabled={deleteMutation.isPending} onClick={() => setDeleteTarget(null)} className="border-white/20 text-white hover:bg-white/10 text-xs">
              Cancel
            </Button>
            <Button type="button" disabled={deleteMutation.isPending} onClick={() => deleteMutation.mutate(deleteTarget._id)} className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer">
              {deleteMutation.isPending ? 'Deleting...' : 'Delete Banner'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
