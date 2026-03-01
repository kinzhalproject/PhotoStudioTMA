import React, { useState, useEffect } from 'react';
import { ArrowLeft, Star, Edit, Trash2, Send, X } from 'lucide-react';
import apiService from '../services/api.service';

const Reviews = ({ onBack }) => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingReview, setEditingReview] = useState(null);
  const [expandedReviews, setExpandedReviews] = useState({});
  const [formData, setFormData] = useState({
    rating: 5,
    text: '',
    service: 'general'  
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

 
  useEffect(() => {
    loadReviews();
  }, []);

  const loadReviews = async () => {
    try {
      setLoading(true);
      const response = await apiService.getPublicReviews({ limit: 50 });
      if (response.success) {
        setReviews(response.reviews || []);
      }
    } catch (error) {
      console.error('Error loading reviews:', error);
      const tg = window.Telegram?.WebApp;
      if (tg && tg.showAlert) {
        tg.showAlert('Ошибка загрузки отзывов');
      } else {
        alert('Ошибка загрузки отзывов');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.text || formData.text.length < 10) {
      const tg = window.Telegram?.WebApp;
      if (tg && tg.showAlert) {
        tg.showAlert('Отзыв должен содержать минимум 10 символов');
      } else {
        alert('Отзыв должен содержать минимум 10 символов');
      }
      return;
    }
    if (formData.rating < 4) {
      const tg = window.Telegram?.WebApp;
      if (tg && tg.showAlert) {
        tg.showAlert('Спасибо за отзыв! ⭐');
      } else {
        alert('Спасибо за отзыв! ⭐');
      }
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await apiService.createReview(formData);
      
      if (response.success) {
        const tg = window.Telegram?.WebApp;
        if (tg && tg.showAlert) {
          tg.showAlert('✅ Спасибо за отзыв! ⭐');
        } else {
          alert('✅ Спасибо за отзыв! ⭐');
        }
        
        setFormData({ rating: 5, text: '', service: 'general' });
        await loadReviews();
      }
    } catch (error) {
      console.error('Error submitting review:', error);
      const errorMessage = error.response?.data?.error || 'Ошибка отправки отзыва';
      const tg = window.Telegram?.WebApp;
      if (tg && tg.showAlert) {
        tg.showAlert(errorMessage);
      } else {
        alert(errorMessage);
      }
      if (tg && tg.showAlert) {
        tg.showAlert(errorMessage);
      } else {
        alert(errorMessage);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    const tg = window.Telegram?.WebApp;
    const confirmed = tg && tg.showConfirm 
      ? await new Promise(resolve => {
          tg.showConfirm('Вы уверены, что хотите удалить этот отзыв?', resolve);
        })
      : window.confirm('Вы уверены, что хотите удалить этот отзыв?');

    if (!confirmed) return;

    try {
      const response = await apiService.deleteReview(reviewId);
      
      if (response.success) {
        if (tg && tg.showAlert) {
          tg.showAlert('✅ Отзыв удален');
        } else {
          alert('✅ Отзыв удален');
        }
        await loadReviews();
      }
    } catch (error) {
      console.error('Error deleting review:', error);
      const errorMessage = error.response?.data?.message || 'Ошибка удаления отзыва';
      if (tg && tg.showAlert) {
        tg.showAlert(errorMessage);
      } else {
        alert(errorMessage);
      }
    }
  };

  const handleEditReview = (review) => {
    setEditingReview({
      ...review,
      originalRating: review.rating,
      originalText: review.text,
      originalService: review.service
    });
  };

  const handleUpdateReview = async () => {
    if (!editingReview.text || editingReview.text.length < 10) {
      const tg = window.Telegram?.WebApp;
      if (tg && tg.showAlert) {
        tg.showAlert('Отзыв должен содержать минимум 10 символов');
      } else {
        alert('Отзыв должен содержать минимум 10 символов');
      }
      return;
    }
    if (editingReview.rating < 4) {
      const tg = window.Telegram?.WebApp;
      if (tg && tg.showAlert) {
        tg.showAlert('Спасибо за отзыв! ⭐');
      } else {
        alert('Спасибо за отзыв! ⭐');
      }
      return;
    }

    try {
      const response = await apiService.updateReview(editingReview._id, {
        rating: editingReview.rating,
        text: editingReview.text,
        service: editingReview.service
      });
      
      if (response.success) {
        const tg = window.Telegram?.WebApp;
        if (tg && tg.showAlert) {
          tg.showAlert(response.message || '✅ Отзыв обновлен');
        } else {
          alert(response.message || '✅ Отзыв обновлен');
        }
        
        setEditingReview(null);
        await loadReviews();
      }
    } catch (error) {
      console.error('Error updating review:', error);
      const errorMessage = error.response?.data?.error || 'Ошибка обновления отзыва';
      const tg = window.Telegram?.WebApp;
      if (tg && tg.showAlert) {
        tg.showAlert(errorMessage);
      } else {
        alert(errorMessage);
      }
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
      'general': 'Общие впечатления',
      'kling-elements': 'Оживить фото',
      'flux-kontext': 'Восстановление фото',
      'real-esrgan': 'Улучшение качества',
      'kling': 'Оживить фото',
      'flux': 'Восстановление фото',
      'both': 'Все сервисы'
    };
    return serviceNames[service] || service;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('ru-RU', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const truncateText = (text, maxLength = 150) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  return (
    <div style={{ minHeight: '100vh', background: '#080b14', padding: '20px' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Header */}
        <button
          onClick={onBack}
          style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px', padding: '10px 20px', fontSize: '15px',
            fontWeight: '600', color: '#f1f5f9', cursor: 'pointer', marginBottom: '32px'
          }}
        >
          <ArrowLeft style={{ width: '20px', height: '20px' }} />
          Назад
        </button>

        <div style={{ textAlign: 'center', marginBottom: '60px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#f1f5f9', marginBottom: '12px' }}>
            ⭐ Отзывы пользователей
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '16px' }}>
            Поделитесь своим опытом использования сервиса
          </p>
        </div>

        {/* Форма добавления отзыва */}
        <div style={{
          background: 'rgba(255,255,255,0.04)',
          borderRadius: '20px',
          border: '1px solid rgba(255,255,255,0.08)',
          padding: '32px',
          marginBottom: '32px'
        }}>
          <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#f1f5f9', marginBottom: '20px' }}>
            📝 Оставить отзыв
          </h2>
          
          <form onSubmit={handleSubmit}>
            {/* Выбор сервиса */}
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: 'rgba(255,255,255,0.6)', marginBottom: '10px' }}>
                О каком сервисе отзыв?
              </label>
              <select
                value={formData.service}
                onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                style={{
                  width: '100%', padding: '12px 16px', fontSize: '15px',
                  borderRadius: '10px', border: '1px solid rgba(255,255,255,0.12)',
                  background: 'rgba(255,255,255,0.06)', color: '#f1f5f9', cursor: 'pointer'
                }}
              >
                <option value="both">🎯 Все сервисы</option>
                <option value="kling-elements">🎬 Оживить фото</option>
                <option value="flux-kontext">🎨 Восстановление фото</option>
              </select>
            </div>

            {/* Рейтинг */}
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: 'rgba(255,255,255,0.6)', marginBottom: '10px' }}>
                Ваша оценка
              </label>

              <div style={{ display: 'flex', gap: '12px' }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    onClick={() => setFormData({ ...formData, rating: star })}
                    style={{
                      width: '40px',
                      height: '40px',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      fill: star <= formData.rating ? '#fbbf24' : 'transparent',
                      color: star <= formData.rating ? '#fbbf24' : '#d1d5db'
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Текст отзыва */}
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: 'rgba(255,255,255,0.6)', marginBottom: '10px' }}>
                Ваш отзыв (минимум 10 символов)
              </label>
              <textarea
                value={formData.text}
                onChange={(e) => setFormData({ ...formData, text: e.target.value })}
                placeholder="Расскажите о вашем опыте использования сервиса..."
                rows={5}
                style={{
                  width: '100%', padding: '12px 16px', fontSize: '15px',
                  borderRadius: '10px', border: '1px solid rgba(255,255,255,0.12)',
                  background: 'rgba(255,255,255,0.06)', color: '#f1f5f9',
                  resize: 'vertical', fontFamily: 'inherit'
                }}
              />
              <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)', marginTop: '6px' }}>
                {formData.text.length} / 1000 символов
              </div>
            </div>

            {/* Кнопка отправки */}
            <button
              type="submit"
              disabled={isSubmitting || !formData.text || formData.text.length < 10}
              style={{
                width: '100%',
                background: (isSubmitting || !formData.text || formData.text.length < 10) 
                  ? '#9ca3af' 
                  : 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
                color: 'white',
                padding: '16px',
                borderRadius: '12px',
                fontWeight: '700',
                fontSize: '18px',
                border: 'none',
                cursor: (isSubmitting || !formData.text || formData.text.length < 10) ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px'
              }}
            >
              <Send style={{ width: '20px', height: '20px' }} />
              {isSubmitting ? 'Отправка...' : 'Отправить отзыв'}
            </button>
          </form>
        </div>

        {/* Список отзывов */}
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#f1f5f9', marginBottom: '20px', textAlign: 'center' }}>
            💬 Все отзывы ({reviews.length})
          </h2>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px 20px' }}>
              <p style={{ fontSize: '17px', color: 'rgba(255,255,255,0.45)' }}>Загрузка отзывов...</p>
            </div>
          ) : reviews.length === 0 ? (
            <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: '16px', padding: '48px 32px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.08)' }}>
              <p style={{ fontSize: '48px', marginBottom: '16px' }}>📭</p>
              <p style={{ fontSize: '18px', fontWeight: '600', color: '#f1f5f9', marginBottom: '8px' }}>
                Пока нет отзывов
              </p>
              <p style={{ fontSize: '15px', color: 'rgba(255,255,255,0.4)' }}>
                Станьте первым, кто оставит отзыв о нашем сервисе!
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {reviews.map((review) => (
                <div
                  key={review._id}
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    borderRadius: '16px', padding: '24px',
                    border: '1px solid rgba(255,255,255,0.08)', position: 'relative'
                  }}
                >
                  {editingReview && editingReview._id === review._id ? (
                    // Режим редактирования
                    <div>
                      <div style={{ marginBottom: '20px' }}>
                        <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: 'rgba(255,255,255,0.6)', marginBottom: '8px' }}>
                          Оценка
                        </label>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              onClick={() => setEditingReview({ ...editingReview, rating: star })}
                              style={{
                                width: '32px',
                                height: '32px',
                                cursor: 'pointer',
                                fill: star <= editingReview.rating ? '#fbbf24' : 'transparent',
                                color: star <= editingReview.rating ? '#fbbf24' : '#d1d5db'
                              }}
                            />
                          ))}
                        </div>
                      </div>

                      <div style={{ marginBottom: '20px' }}>
                        <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: 'rgba(255,255,255,0.6)', marginBottom: '8px' }}>
                          Текст отзыва
                        </label>
                        <textarea
                          value={editingReview.text}
                          onChange={(e) => setEditingReview({ ...editingReview, text: e.target.value })}
                          rows={4}
                          style={{
                            width: '100%',
                            padding: '12px',
                            fontSize: '15px',
                            borderRadius: '12px',
                            border: '1px solid rgba(255,255,255,0.12)',
                            resize: 'vertical',
                            fontFamily: 'inherit',
                            background: 'rgba(255,255,255,0.06)',
                            color: '#f1f5f9',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      <div style={{ display: 'flex', gap: '12px' }}>
                        <button
                          onClick={handleUpdateReview}
                          style={{
                            flex: 1,
                            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                            color: 'white',
                            padding: '12px',
                            borderRadius: '12px',
                            fontWeight: '600',
                            border: 'none',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px'
                          }}
                        >
                          <Send style={{ width: '16px', height: '16px' }} />
                          Сохранить
                        </button>
                        <button
                          onClick={handleCancelEdit}
                          style={{
                            flex: 1,
                            background: '#ef4444',
                            color: 'white',
                            padding: '12px',
                            borderRadius: '12px',
                            fontWeight: '600',
                            border: 'none',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px'
                          }}
                        >
                          <X style={{ width: '16px', height: '16px' }} />
                          Отмена
                        </button>
                      </div>
                    </div>
                  ) : (
                    // Обычный режим просмотра
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
                        <div>
                          <div style={{ fontWeight: '700', fontSize: '16px', color: '#f1f5f9', marginBottom: '4px' }}>
                            {review.userName}
                          </div>
                          <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)' }}>
                            {formatDate(review.createdAt)}
                          </div>
                        </div>
                        
                        {/* Кнопки редактирования и удаления */}
                        <div style={{ display: 'flex', gap: '8px' }}>
                          {review.canEdit && (
                            <button
                              onClick={() => handleEditReview(review)}
                              style={{
                                background: 'rgba(255,255,255,0.07)', border: 'none',
                                borderRadius: '8px', padding: '7px 10px',
                                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
                              }}
                            >
                              <Edit style={{ width: '16px', height: '16px', color: 'rgba(255,255,255,0.5)' }} />
                            </button>
                          )}
                          
                          {/* ✅ Кнопка удаления ТОЛЬКО для админов */}
                          {review.canDelete && (
                            <button
                              onClick={() => handleDeleteReview(review._id)}
                              style={{
                                background: 'rgba(239,68,68,0.12)', border: 'none',
                                borderRadius: '8px', padding: '7px 10px',
                                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
                              }}
                            >
                              <Trash2 style={{ width: '16px', height: '16px', color: '#dc2626' }} />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Сервис */}
                      <div style={{
                        display: 'inline-block',
                        background: 'rgba(168,85,247,0.15)',
                        color: '#c4b5fd',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        fontSize: '12px',
                        fontWeight: '600',
                        marginBottom: '12px'
                      }}>
                        {getServiceName(review.service)}
                      </div>

                      {/* Рейтинг */}
                      <div style={{ display: 'flex', gap: '4px', marginBottom: '16px' }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            style={{
                              width: '20px',
                              height: '20px',
                              fill: star <= review.rating ? '#fbbf24' : 'transparent',
                              color: star <= review.rating ? '#fbbf24' : '#d1d5db'
                            }}
                          />
                        ))}
                      </div>

                      {/* Текст отзыва */}
                      <p style={{
                        fontSize: '16px',
                        lineHeight: '1.6',
                        color: '#e2e8f0',
                        marginBottom: '16px',
                        whiteSpace: 'pre-wrap'
                      }}>
                        {expandedReviews[review._id] || review.text.length <= 150
                          ? review.text
                          : truncateText(review.text, 150)}
                      </p>

                      {/* Кнопка "Показать больше" */}
                      {review.text.length > 150 && (
                        <button
                          onClick={() => toggleExpandReview(review._id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#a855f7',
                            fontWeight: '600',
                            cursor: 'pointer',
                            fontSize: '14px',
                            padding: 0,
                            marginTop: '8px'
                          }}
                        >
                          {expandedReviews[review._id] ? '▲ Свернуть' : '▼ Показать полностью'}
                        </button>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Reviews;