'use client';

import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/AdminLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import ContentForm from '@/components/admin/ContentForm';
import { useLanguage } from '@/contexts/LanguageContext';
import { 
  Film, 
  Tv, 
  BookOpen, 
  Plus,
  Search,
  Filter,
  Grid,
  List,
  Eye,
  Edit,
  Trash2,
  Upload,
  Calendar,
  Clock,
  Star,
  Users,
  Play,
  RefreshCw,
  AlertCircle,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  getContentStats,
  subscribeToMovies,
  subscribeToSeries,
  subscribeToStories,
  addMovie,
  addSeries,
  addStory,
  updateMovie,
  updateSeries,
  updateStory,
  deleteMovie,
  deleteSeries,
  deleteStory,
  formatDuration,
  formatReadTime,
  getContentTypeIcon,
  getContentTypeColor
} from '@/lib/content-management';
import SeasonsManager from '@/components/admin/SeasonsManager';
import { Loading } from '@/components/ui/Loading';
import { Movie, Series, Story } from '@/types';

type ContentItem = Movie | Series | Story;

export default function AdminContentPage() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'movies' | 'series' | 'stories'>('movies');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive' | 'draft'>('all');
  
  // Data states
  const [movies, setMovies] = useState<Movie[]>([]);
  const [series, setSeries] = useState<Series[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Form states
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<ContentItem | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  
  // Action states
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Seasons management
  const [showSeasonsManager, setShowSeasonsManager] = useState(false);
  const [selectedSeries, setSelectedSeries] = useState<Series | null>(null);

  // Load content stats
  useEffect(() => {
    const loadStats = async () => {
      try {
        const result = await getContentStats();
        if (result.success) {
          setStats(result.data);
        }
      } catch (error) {
        console.error('Error loading stats:', error);
      }
    };
    loadStats();
  }, []);

  // Subscribe to real-time updates
  useEffect(() => {
    const unsubscribeMovies = subscribeToMovies((data) => {
      setMovies(data);
      setLoading(false);
    });

    const unsubscribeSeries = subscribeToSeries((data) => {
      setSeries(data);
    });

    const unsubscribeStories = subscribeToStories((data) => {
      setStories(data);
    });

    return () => {
      unsubscribeMovies();
      unsubscribeSeries();
      unsubscribeStories();
    };
  }, []);

  const getCurrentContent = (): ContentItem[] => {
    switch (activeTab) {
      case 'movies': return movies;
      case 'series': return series;
      case 'stories': return stories;
      default: return [];
    }
  };

  const filteredContent = getCurrentContent().filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         ('description' in item ? item.description.toLowerCase().includes(searchQuery.toLowerCase()) : false);
    const matchesStatus = filterStatus === 'all' || 
                         (filterStatus === 'active' ? item.isActive : !item.isActive);
    return matchesSearch && matchesStatus;
  });

  const handleAddContent = () => {
    setEditingItem(null);
    setShowForm(true);
  };

  const handleEditContent = (item: ContentItem) => {
    setEditingItem(item);
    setShowForm(true);
  };

  const handleDeleteContent = async (item: ContentItem) => {
    if (!confirm(`Are you sure you want to delete "${item.title}"? This action cannot be undone.`)) {
      return;
    }

    setActionLoading(item.id);
    setError(null);

    try {
      let result;
      if (activeTab === 'movies') {
        result = await deleteMovie(item.id);
      } else if (activeTab === 'series') {
        result = await deleteSeries(item.id);
      } else {
        result = await deleteStory(item.id);
      }

      if (!result.success) {
        setError(result.error || 'Failed to delete content');
      }
    } catch (error) {
      console.error('Error deleting content:', error);
      setError('Failed to delete content');
    } finally {
      setActionLoading(null);
    }
  };

  const handleFormSubmit = async (formData: any) => {
    setFormLoading(true);
    setError(null);

    try {
      let result;
      if (activeTab === 'movies') {
        if (editingItem) {
          result = await updateMovie(editingItem.id, formData);
        } else {
          result = await addMovie(formData);
        }
      } else if (activeTab === 'series') {
        if (editingItem) {
          result = await updateSeries(editingItem.id, formData);
        } else {
          result = await addSeries(formData);
        }
      } else {
        if (editingItem) {
          result = await updateStory(editingItem.id, formData);
        } else {
          result = await addStory(formData);
        }
      }

      if (result.success) {
        setShowForm(false);
        setEditingItem(null);
      } else {
        setError(result.error || 'Failed to save content');
      }
    } catch (error) {
      console.error('Error saving content:', error);
      setError('Failed to save content');
    } finally {
      setFormLoading(false);
    }
  };

  const handleManageSeasons = (series: Series) => {
    setSelectedSeries(series);
    setShowSeasonsManager(true);
  };

  const contentTabs = [
    {
      id: 'movies' as const,
      label: 'Movies',
      icon: Film,
      count: movies.length,
      color: 'text-red-400',
      bgColor: 'bg-red-500/20'
    },
    {
      id: 'series' as const,
      label: 'TV Series',
      icon: Tv,
      count: series.length,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/20'
    },
    {
      id: 'stories' as const,
      label: 'Stories',
      icon: BookOpen,
      count: stories.length,
      color: 'text-green-400',
      bgColor: 'bg-green-500/20'
    }
  ];

  const getContentDuration = (item: ContentItem) => {
    if ('duration' in item) {
      return formatDuration(item.duration);
    } else if ('estimatedReadTime' in item) {
      return formatReadTime(item.estimatedReadTime);
    } else if ('totalSeasons' in item) {
      return `${item.totalSeasons} season${item.totalSeasons > 1 ? 's' : ''}`;
    }
    return '';
  };

  const getContentType = (item: ContentItem): 'movie' | 'series' | 'story' => {
    if ('duration' in item) return 'movie';
    if ('totalSeasons' in item) return 'series';
    return 'story';
  };

  if (loading) {
    return (
      <ProtectedRoute requireAdmin>
        <AdminLayout>
          <div className="container-mobile flex items-center justify-center min-h-96">
            <div className="text-center">
              <div className="relative">
                <div className="absolute inset-0 water-ripple"></div>
                <Loading size="lg" text="Loading content..." variant="splash" />
              </div>
            </div>
          </div>
        </AdminLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute requireAdmin>
      <AdminLayout>
        <div className="container-mobile space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between py-4">
            <div>
              <h1 className="text-responsive-2xl font-bold text-gradient">
                Content Management
              </h1>
              <p className="text-dark-400">
                Manage movies, series, and stories
              </p>
            </div>
            <button 
              onClick={handleAddContent}
              className="button-primary flex items-center space-x-2"
            >
              <Plus size={20} />
              <span>Add Content</span>
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div className="glass-effect rounded-lg p-4 border border-red-500/50">
              <div className="flex items-center space-x-3">
                <AlertCircle size={20} className="text-red-400" />
                <p className="text-red-400">{error}</p>
                <button
                  onClick={() => setError(null)}
                  className="ml-auto text-red-400 hover:text-red-300"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
          )}

          {/* Content Tabs */}
          <div className="glass-effect rounded-lg p-1">
            <div className="flex space-x-1">
              {contentTabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 flex items-center justify-center space-x-2 px-4 py-3 rounded-lg transition-all duration-200 ${
                      activeTab === tab.id
                        ? 'bg-primary-500 text-white'
                        : 'text-dark-300 hover:text-dark-100 hover:bg-dark-800/50'
                    }`}
                  >
                    <Icon size={20} />
                    <span className="font-medium">{tab.label}</span>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      activeTab === tab.id ? 'bg-white/20' : tab.bgColor + ' ' + tab.color
                    }`}>
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search and Filters */}
          <div className="glass-effect rounded-lg p-4 space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-400" size={20} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 placeholder-dark-400 focus-ring"
                  placeholder="Search content..."
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as typeof filterStatus)}
                  className="bg-dark-800 border border-dark-600 rounded-lg px-4 py-3 text-dark-100"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
                <div className="flex bg-dark-800 border border-dark-600 rounded-lg">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-3 ${viewMode === 'grid' ? 'bg-primary-500 text-white' : 'text-dark-400 hover:text-dark-100'}`}
                  >
                    <Grid size={20} />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-3 ${viewMode === 'list' ? 'bg-primary-500 text-white' : 'text-dark-400 hover:text-dark-100'}`}
                  >
                    <List size={20} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Content Grid/List */}
          {filteredContent.length === 0 ? (
            <div className="glass-effect rounded-lg p-8 text-center">
              <Film size={48} className="mx-auto text-dark-600 mb-4" />
              <h3 className="text-lg font-semibold text-dark-300 mb-2">
                No content found
              </h3>
              <p className="text-dark-400">
                Try adjusting your search criteria or add new content
              </p>
            </div>
          ) : (
            <div className={viewMode === 'grid' 
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
              : 'space-y-4'
            }>
              {filteredContent.map((item, index) => {
                const contentType = getContentType(item);
                const typeColor = getContentTypeColor(contentType);
                
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className={`glass-effect rounded-lg overflow-hidden hover:bg-dark-800/30 transition-all duration-200 group ${
                      viewMode === 'list' ? 'flex' : ''
                    }`}
                  >
                    {/* Thumbnail */}
                    <div className={`relative ${viewMode === 'list' ? 'w-32 h-20 flex-shrink-0' : 'aspect-video'}`}>
                      <div className="w-full h-full bg-dark-700 flex items-center justify-center">
                        {item.thumbnailUrl ? (
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              e.currentTarget.nextElementSibling?.classList.remove('hidden');
                            }}
                          />
                        ) : null}
                        <div className="w-full h-full flex items-center justify-center hidden">
                          <Play size={32} className="text-dark-500" />
                        </div>
                      </div>
                      <div className="absolute top-2 left-2">
                        <span className={`text-xs px-2 py-1 rounded ${typeColor}`}>
                          {getContentTypeIcon(contentType)} {contentType.toUpperCase()}
                        </span>
                      </div>
                      <div className="absolute top-2 right-2">
                        <span className={`text-xs px-2 py-1 rounded ${
                          item.isActive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                        }`}>
                          {item.isActive ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </div>
                      <div className="absolute bottom-2 right-2">
                        <div className="flex items-center space-x-1 bg-black/50 rounded px-2 py-1">
                          <Star size={12} className="text-yellow-400" />
                          <span className="text-xs text-white">{item.rating || 0}</span>
                        </div>
                      </div>
                    </div>

                    {/* Content Info */}
                    <div className={`p-4 ${viewMode === 'list' ? 'flex-1' : ''}`}>
                      <h3 className="font-semibold text-dark-100 mb-2 group-hover:text-primary-400 transition-colors duration-200 line-clamp-2">
                        {item.title}
                      </h3>
                      
                      <div className="flex flex-wrap gap-2 mb-3">
                        {item.genre.slice(0, 3).map((g, idx) => (
                          <span key={idx} className="text-xs bg-dark-700 text-dark-300 px-2 py-1 rounded">
                            {g}
                          </span>
                        ))}
                        {item.genre.length > 3 && (
                          <span className="text-xs bg-dark-700 text-dark-300 px-2 py-1 rounded">
                            +{item.genre.length - 3}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-sm text-dark-400 mb-3">
                        <div className="flex items-center space-x-1">
                          <Clock size={14} />
                          <span>{getContentDuration(item)}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Users size={14} />
                          <span>{item.views.toLocaleString()}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-dark-500">
                        <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                        <div className="flex space-x-2">
                          {contentType === 'series' && (
                            <button 
                              onClick={() => handleManageSeasons(item as Series)}
                              className="text-dark-400 hover:text-blue-400 transition-colors"
                              title="Manage Seasons"
                            >
                              <Tv size={16} />
                            </button>
                          )}
                          <button 
                            onClick={() => handleEditContent(item)}
                            className="text-dark-400 hover:text-yellow-400 transition-colors"
                            title="Edit"
                          >
                            <Edit size={16} />
                          </button>
                          <button 
                            onClick={() => handleDeleteContent(item)}
                            disabled={actionLoading === item.id}
                            className="text-dark-400 hover:text-red-400 transition-colors disabled:opacity-50"
                            title="Delete"
                          >
                            {actionLoading === item.id ? (
                              <RefreshCw size={16} className="animate-spin" />
                            ) : (
                              <Trash2 size={16} />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Quick Stats */}
          {stats && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="glass-effect rounded-lg p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center">
                    <Film size={20} className="text-red-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-dark-100">{stats.totalMovies}</p>
                    <p className="text-sm text-dark-400">Total Movies</p>
                  </div>
                </div>
              </div>
              
              <div className="glass-effect rounded-lg p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                    <Tv size={20} className="text-blue-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-dark-100">{stats.totalSeries}</p>
                    <p className="text-sm text-dark-400">TV Series</p>
                  </div>
                </div>
              </div>
              
              <div className="glass-effect rounded-lg p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                    <BookOpen size={20} className="text-green-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-dark-100">{stats.totalStories}</p>
                    <p className="text-sm text-dark-400">Stories</p>
                  </div>
                </div>
              </div>
              
              <div className="glass-effect rounded-lg p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                    <Upload size={20} className="text-purple-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-dark-100">{stats.totalContent}</p>
                    <p className="text-sm text-dark-400">Total Content</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Content Form Modal */}
          <ContentForm
            isOpen={showForm}
            onClose={() => {
              setShowForm(false);
              setEditingItem(null);
            }}
            onSubmit={handleFormSubmit}
            type={activeTab === 'movies' ? 'movie' : activeTab === 'series' ? 'series' : 'story'}
            editData={editingItem}
            loading={formLoading}
          />

          {/* Seasons Manager Modal */}
          {selectedSeries && (
            <SeasonsManager
              isOpen={showSeasonsManager}
              onClose={() => {
                setShowSeasonsManager(false);
                setSelectedSeries(null);
              }}
              series={selectedSeries}
            />
          )}
        </div>
      </AdminLayout>
    </ProtectedRoute>
  );
}