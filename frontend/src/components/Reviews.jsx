import React, { useState, useEffect } from 'react';
import { ArrowLeft, Star, Calendar, Trash2, Edit2, Send, X, Check } from 'lucide-react';
import apiService from '../services/api.service';

const Reviews = ({ onBack }) => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [averageRating, setAverageRating] = useState(0);
  const [editingReview, setEditingReview] = useState(null);
  const [expandedReviews, setExpandedReviews] = useState({});
  const [formData, setFormData] = useState({
    rating: 5,
    text: '',
    service: 'both'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Загрузка отзывов при монтировании
  useEffect(() => {
    loadReviews();
    loadAverageRating();
  }, []);

  const loadReviews = async () => {
    try {
      setLoading(true);
      const data = await apiService.getPublicReviews({ limit: 50 });
      setReviews(data.reviews || []);
    } catch (error) {
      console.error('Ошибка загрузки отзывов:', error);
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  const loadAverageRating = async () => {
    try {
      const data = await apiService.getAverageRating();
      console.log('Average rating data:', data);
      setAverageRating(data.averageRating || 0);
    } catch (error) {
      console.error('Ошибка загрузки рейтинга:', error);
      setAverageRating(0);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (isSubmitting) return;
    if (formData.text.trim().length < 10) return;
    
    setIsSubmitting(true);
    
    try {
      await apiService.createReview({
        rating: formData.rating,
        text: formData.text.trim(),
        service: formData.service
      });
      
      setFormData({
        rating: 5,
        text: '',
        service: 'both'
      });
      
      await loadReviews();
      await loadAverageRating();
      
      alert('✅ Отзыв отправлен на модерацию!');
    } catch (error) {
      console.error('Error submitting review:', error);
      alert('❌ ' + (error.response?.data?.error || 'Ошибка при отправке отзыва'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleHelpful = async (reviewId) => {
    try {
      await apiService.toggleHelpful(reviewId);
      await loadReviews();
    } catch (error) {
      console.error('Ошибка:', error);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Вы уверены, что хотите удалить этот отзыв?')) {
      return;
    }

    try {
      await apiService.deleteReview(reviewId);
      alert('✅ Отзыв удален');
      await loadReviews();
    } catch (error) {
      console.error('Error deleting review:', error);
      alert('❌ Ошибка при удалении отзыва');
    }
  };

  const handleEditReview = (review) => {
    setEditingReview({
      id: review._id,
      rating: review.rating,
      text: review.text,
      service: review.service
    });
  };

  const handleUpdateReview = async () => {
    if (!editingReview || editingReview.text.trim().length < 10) {
      alert('Отзыв должен содержать минимум 10 символов');
      return;
    }

    try {
      await apiService.updateReview(editingReview.id, {
        rating: editingReview.rating,
        text: editingReview.text.trim(),
        service: editingReview.service
      });
      
      setEditingReview(null);
      alert('✅ Отзыв обновлен');
      await loadReviews();
    } catch (error) {
      console.error('Error updating review:', error);
      alert('❌ Ошибка при обновлении отзыва');
    }
  };

  const handleCancelEdit = () => {
    setEditingReview(null);
  };

  const toggleExpandReview = (reviewId) => {
    setExpandedReviews(prev => ({
      ...prev,
      [reviewId]: !prev[reviewId]
    }));
  };

  const getServiceName = (service) => {
    const serviceNames = {
      'kling': 'Оживление фото',
      'kling-elements': 'Оживление фото',
      'flux': 'Реставрация фото',
      'flux-kontext': 'Реставрация фото',
      'both': 'Оба сервиса',
      'general': 'Общий отзыв'
    };
    return serviceNames[service] || service;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const truncateText = (text, maxLength = 150) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #faf5ff 0%, #eff6ff 50%, #fce7f3 100%)', 
      padding: '20px',
      overflowX: 'hidden'
    }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        <button
          onClick={onBack}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: 'white',
            border: '2px solid #e5e7eb',
            borderRadius: '12px',
            padding: '12px 24px',
            fontSize: '16px',
            fontWeight: '600',
            color: '#374151',
            cursor: 'pointer',
            transition: 'all 0.3s',
            marginBottom: '32px'
          }}
          onMouseEnter={(e) => {
            e.target.style.backgroundColor = '#f9fafb';
            e.target.style.borderColor = '#d1d5db';
          }}
          onMouseLeave={(e) => {
            e.target.style.backgroundColor = 'white';
            e.target.style.borderColor = '#e5e7eb';
          }}
        >
          <ArrowLeft style={{ width: '20px', height: '20px' }} />
          Назад
        </button>

        <div style={{
          backgroundColor: 'white',
          borderRadius: '20px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
          padding: '40px',
          marginBottom: '60px',
          border: '2px solid #e5e7eb'
        }}>
          <h2 style={{ 
            fontSize: '28px', 
            fontWeight: 'bold', 
            color: '#1f2937', 
            marginBottom: '32px', 
            textAlign: 'center',
            wordWrap: 'break-word'
          }}>
            Поделитесь вашим отзывом
          </h2>
          
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '24px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                Оценка *
              </label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: '4px', cursor: 'pointer' }}>
                  {[1, 2, 3, 4, 5].map(i => (
                    <Star
                      key={i}
                      onClick={() => setFormData({ ...formData, rating: i })}
                      fill={i <= formData.rating ? '#eab308' : 'none'}
                      stroke={i <= formData.rating ? '#eab308' : '#D1D5DB'}
                      style={{ width: '32px', height: '32px', cursor: 'pointer' }}
                    />
                  ))}
                </div>
                <span style={{ color: '#6b7280', fontWeight: '600', fontSize: '18px' }}>{formData.rating}/5</span>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                Какой сервис использовали?
              </label>
              <select
                value={formData.service}
                onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: '12px',
                  border: '2px solid #e5e7eb',
                  fontSize: '16px',
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                  transition: 'border-color 0.3s',
                  boxSizing: 'border-box'
                }}
                onFocus={(e) => e.target.style.borderColor = '#a855f7'}
                onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
              >
                <option value="kling">Оживление фото</option>
                <option value="flux">Реставрация фото</option>
                <option value="both">Оба сервиса</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                Ваш отзыв * (минимум 10 символов)
              </label>
              <textarea
                value={formData.text}
                onChange={(e) => setFormData({ ...formData, text: e.target.value })}
                placeholder="Поделитесь своим мнением о нашем сервисе..."
                style={{
                  width: '100%',
                  minHeight: '150px',
                  padding: '16px',
                  borderRadius: '12px',
                  border: '2px solid #e5e7eb',
                  fontSize: '16px',
                  fontFamily: 'inherit',
                  resize: 'vertical',
                  transition: 'border-color 0.3s',
                  boxSizing: 'border-box'
                }}
                onFocus={(e) => e.target.style.borderColor = '#a855f7'}
                onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
              />
              <div style={{ 
                fontSize: '14px', 
                color: formData.text.length < 10 ? '#ef4444' : '#10b981',
                marginTop: '4px'
              }}>
                {formData.text.length}/1000 символов {formData.text.length < 10 && `(минимум 10)`}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || formData.text.trim().length < 10}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                width: '100%',
                background: (isSubmitting || formData.text.trim().length < 10) 
                  ? '#d1d5db' 
                  : 'linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                padding: '16px 32px',
                fontSize: '18px',
                fontWeight: '700',
                cursor: (isSubmitting || formData.text.trim().length < 10) ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s',
                opacity: (isSubmitting || formData.text.trim().length < 10) ? 0.6 : 1
              }}
              onMouseEnter={(e) => {
                if (!isSubmitting && formData.text.trim().length >= 10) {
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 8px 16px rgba(168, 85, 247, 0.4)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isSubmitting && formData.text.trim().length >= 10) {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = 'none';
                }
              }}
            >
              <Send style={{ width: '20px', height: '20px' }} />
              {isSubmitting ? 'Отправка...' : 'Отправить отзыв'}
            </button>
          </form>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: '#6b7280', fontSize: '18px' }}>
            Загрузка отзывов...
          </div>
        ) : reviews.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: '#6b7280', fontSize: '18px' }}>
            Пока нет отзывов. Будьте первым!
          </div>
        ) : (
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 350px), 1fr))', 
            gap: '24px', 
            marginBottom: '60px' 
          }}>
            {reviews.map((review) => (
              <div
                key={review._id}
                style={{
                  backgroundColor: 'white',
                  borderRadius: '20px',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
                  padding: '24px',
                  border: review.isPending ? '2px solid #fbbf24' : '2px solid #e5e7eb',
                  transition: 'all 0.3s',
                  position: 'relative',
                  overflow: 'hidden',
                  wordWrap: 'break-word',
                  overflowWrap: 'break-word'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = review.isPending ? '#f59e0b' : '#a855f7';
                  e.currentTarget.style.transform = 'translateY(-4px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = review.isPending ? '#fbbf24' : '#e5e7eb';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                {review.isPending && (
                  <div style={{
                    position: 'absolute',
                    top: '12px',
                    right: '12px',
                    backgroundColor: '#fef3c7',
                    color: '#92400e',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontWeight: '600'
                  }}>
                    На модерации
                  </div>
                )}
                
                {editingReview && editingReview.id === review._id ? (
                  <div style={{ display: 'grid', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                        Оценка
                      </label>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        {[1, 2, 3, 4, 5].map(i => (
                          <Star
                            key={i}
                            onClick={() => setEditingReview({ ...editingReview, rating: i })}
                            fill={i <= editingReview.rating ? '#eab308' : 'none'}
                            stroke={i <= editingReview.rating ? '#eab308' : '#D1D5DB'}
                            style={{ width: '24px', height: '24px', cursor: 'pointer' }}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                        Текст отзыва
                      </label>
                      <textarea
                        value={editingReview.text}
                        onChange={(e) => setEditingReview({ ...editingReview, text: e.target.value })}
                        style={{
                          width: '100%',
                          minHeight: '100px',
                          padding: '12px',
                          borderRadius: '8px',
                          border: '2px solid #e5e7eb',
                          fontSize: '14px',
                          fontFamily: 'inherit',
                          resize: 'vertical',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={handleUpdateReview}
                        style={{
                          flex: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          padding: '10px 16px',
                          backgroundColor: '#10b981',
                          color: 'white',
                          border: 'none',
                          borderRadius: '8px',
                          fontSize: '14px',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        <Check style={{ width: '16px', height: '16px' }} />
                        Сохранить
                      </button>
                      <button
                        onClick={handleCancelEdit}
                        style={{
                          flex: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          padding: '10px 16px',
                          backgroundColor: '#6b7280',
                          color: 'white',
                          border: 'none',
                          borderRadius: '8px',
                          fontSize: '14px',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        <X style={{ width: '16px', height: '16px' }} />
                        Отмена
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '16px' }}>
                      <div style={{ fontSize: '40px', lineHeight: '1', flexShrink: 0 }}>👤</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ marginBottom: '8px' }}>
                          <div style={{ 
                            fontWeight: 'bold', 
                            color: '#1f2937', 
                            fontSize: '18px',
                            wordBreak: 'break-word',
                            marginBottom: '4px'
                          }}>
                            {review.userName || 'Пользователь'}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px', color: '#6b7280' }}>
                            <Calendar style={{ width: '14px', height: '14px', flexShrink: 0 }} />
                            {formatDate(review.createdAt)}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '3px', marginBottom: '8px' }}>
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              style={{ width: '16px', height: '16px' }}
                              fill={i < review.rating ? "#eab308" : "none"}
                              stroke={i < review.rating ? "#eab308" : "#D1D5DB"}
                            />
                          ))}
                        </div>
                        <div style={{
                          backgroundColor: '#f3f4f6',
                          color: '#4b5563',
                          padding: '4px 10px',
                          borderRadius: '10px',
                          fontSize: '11px',
                          fontWeight: '600',
                          display: 'inline-block'
                        }}>
                          {getServiceName(review.service)}
                        </div>
                      </div>
                    </div>
                    <p style={{ 
                      color: '#374151', 
                      lineHeight: '1.6', 
                      fontSize: '15px', 
                      marginBottom: '12px',
                      wordBreak: 'break-word',
                      overflowWrap: 'break-word',
                      whiteSpace: 'pre-wrap'
                    }}>
                      {expandedReviews[review._id] || review.text.length <= 150 
                        ? review.text 
                        : truncateText(review.text, 150)}
                    </p>
                    {review.text.length > 150 && (
                      <button
                        onClick={() => toggleExpandReview(review._id)}
                        style={{
                          backgroundColor: 'transparent',
                          border: 'none',
                          color: '#a855f7',
                          cursor: 'pointer',
                          fontSize: '14px',
                          fontWeight: '600',
                          padding: '0',
                          marginBottom: '12px'
                        }}
                      >
                        {expandedReviews[review._id] ? 'Скрыть' : 'Читать далее'}
                      </button>
                    )}
                    {review.adminResponse && review.adminResponse.text && (
                      <div style={{
                        backgroundColor: '#f0f9ff',
                        border: '1px solid #bae6fd',
                        borderRadius: '12px',
                        padding: '12px',
                        marginBottom: '12px',
                        wordBreak: 'break-word'
                      }}>
                        <div style={{ fontSize: '12px', fontWeight: '600', color: '#0284c7', marginBottom: '4px' }}>
                          Ответ администратора:
                        </div>
                        <div style={{ fontSize: '14px', color: '#334155', whiteSpace: 'pre-wrap' }}>
                          {review.adminResponse.text}
                        </div>
                      </div>
                    )}
                    {review.canEdit && (
                      <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                        <button
                          onClick={() => handleEditReview(review)}
                          style={{
                            flex: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            padding: '8px 12px',
                            backgroundColor: '#3b82f6',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '13px',
                            fontWeight: '600',
                            cursor: 'pointer'
                          }}
                        >
                          <Edit2 style={{ width: '14px', height: '14px' }} />
                          Изменить
                        </button>
                        <button
                          onClick={() => handleDeleteReview(review._id)}
                          style={{
                            flex: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            padding: '8px 12px',
                            backgroundColor: '#ef4444',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '13px',
                            fontWeight: '600',
                            cursor: 'pointer'
                          }}
                        >
                          <Trash2 style={{ width: '14px', height: '14px' }} />
                          Удалить
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        )}

        <div style={{
          background: 'linear-gradient(135deg, #eab308 0%, #f59e0b 100%)',
          color: 'white',
          borderRadius: '20px',
          padding: '40px 20px',
          textAlign: 'center',
          overflow: 'hidden'
        }}>
          <Star style={{ width: '56px', height: '56px', margin: '0 auto 16px' }} />
          <h3 style={{ 
            fontSize: 'clamp(24px, 5vw, 32px)', 
            fontWeight: 'bold', 
            marginBottom: '12px',
            wordWrap: 'break-word',
            padding: '0 10px'
          }}>
            Присоединяйтесь к нам!
          </h3>
          <p style={{ 
            fontSize: 'clamp(16px, 3vw, 20px)', 
            opacity: 0.9,
            wordWrap: 'break-word',
            padding: '0 10px',
            maxWidth: '600px',
            margin: '0 auto'
          }}>
            Станьте частью нашего сообщества довольных пользователей
          </p>
        </div>
      </div>
    </div>
  );
};

export default Reviews;