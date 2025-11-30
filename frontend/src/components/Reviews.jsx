import React, { useState, useEffect } from 'react';
import { ArrowLeft, Star, ThumbsUp, Edit, Trash2, Send, X } from 'lucide-react';
import apiService from '../services/api.service';

const Reviews = ({ onBack }) => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingReview, setEditingReview] = useState(null);
  const [expandedReviews, setExpandedReviews] = useState({});
  const [formData, setFormData] = useState({
    rating: 5,
    text: '',
    service: 'general'  // Изменено с 'both' на 'general'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Загрузка отзывов при монтировании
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
    //BadReview
    // ✅ Проверка рейтинга на фронтенде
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
    
    // Подтверждение удаления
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
    //BadReview
    // ✅ Проверка рейтинга на фронтенде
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
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #faf5ff 0%, #eff6ff 50%, #fce7f3 100%)', padding: '20px' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Header */}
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

        <div style={{ textAlign: 'center', marginBottom: '60px' }}>
          <h1 style={{ fontSize: '42px', fontWeight: 'bold', color: '#1f2937', marginBottom: '16px' }}>
            ⭐ Отзывы пользователей
          </h1>
          <p style={{ color: '#6b7280', fontSize: '18px' }}>
            Поделитесь своим опытом использования сервиса
          </p>
        </div>

        {/* Форма добавления отзыва */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '20px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
          padding: '40px',
          marginBottom: '40px'
        }}>
          <h2 style={{ fontSize: '28px', fontWeight: 'bold', color: '#1f2937', marginBottom: '24px' }}>
            📝 Оставить отзыв
          </h2>
          
          <form onSubmit={handleSubmit}>
            {/* Выбор сервиса */}
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>
                О каком сервисе отзыв?
              </label>
              <select
                value={formData.service}
                onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                style={{
                  width: '100%',
                  padding: '14px 18px',
                  fontSize: '16px',
                  borderRadius: '12px',
                  border: '2px solid #e5e7eb',
                  backgroundColor: 'white',
                  cursor: 'pointer',
                  transition: 'all 0.3s'
                }}
              >
                <option value="both">🎯 Все сервисы</option>
                <option value="kling-elements">🎬 Оживить фото</option>
                <option value="flux-kontext">🎨 Восстановление фото</option>
              </select>
            </div>

            {/* Рейтинг */}
            <div style={{ marginBottom: '24px' }}>
              <label
                style={{
                  display: 'block',
                  fontSize: '16px',
                  fontWeight: '600',
                  color: '#374151',
                  marginBottom: '12px'
                }}
              >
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
              <label style={{ display: 'block', fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>
                Ваш отзыв (минимум 10 символов)
              </label>
              <textarea
                value={formData.text}
                onChange={(e) => setFormData({ ...formData, text: e.target.value })}
                placeholder="Расскажите о вашем опыте использования сервиса..."
                rows={5}
                style={{
                  width: '100%',
                  padding: '14px 18px',
                  fontSize: '16px',
                  borderRadius: '12px',
                  border: '2px solid #e5e7eb',
                  resize: 'vertical',
                  fontFamily: 'inherit',
                  transition: 'all 0.3s'
                }}
              />
              <div style={{ fontSize: '14px', color: '#6b7280', marginTop: '8px' }}>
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
          <h2 style={{ fontSize: '28px', fontWeight: 'bold', color: '#1f2937', marginBottom: '24px', textAlign: 'center' }}>
            💬 Все отзывы ({reviews.length})
          </h2>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px 20px' }}>
              <p style={{ fontSize: '18px', color: '#6b7280' }}>Загрузка отзывов...</p>
            </div>
          ) : reviews.length === 0 ? (
            <div style={{
              backgroundColor: 'white',
              borderRadius: '20px',
              padding: '60px 40px',
              textAlign: 'center',
              boxShadow: '0 8px 32px rgba(0,0,0,0.12)'
            }}>
              <p style={{ fontSize: '48px', marginBottom: '16px' }}>📭</p>
              <p style={{ fontSize: '20px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                Пока нет отзывов
              </p>
              <p style={{ fontSize: '16px', color: '#6b7280' }}>
                Станьте первым, кто оставит отзыв о нашем сервисе!
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {reviews.map((review) => (
                <div
                  key={review._id}
                  style={{
                    backgroundColor: 'white',
                    borderRadius: '20px',
                    padding: '32px',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
                    position: 'relative'
                  }}
                >
                  {editingReview && editingReview._id === review._id ? (
                    // Режим редактирования
                    <div>
                      <div style={{ marginBottom: '20px' }}>
                        <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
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
                        <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                          Текст отзыва
                        </label>
                        <textarea
                          value={editingReview.text}
                          onChange={(e) => setEditingReview({ ...editingReview, text: e.target.value })}
                          rows={4}
                          style={{
                            width: '100%',
                            padding: '12px',
                            fontSize: '16px',
                            borderRadius: '12px',
                            border: '2px solid #e5e7eb',
                            resize: 'vertical',
                            fontFamily: 'inherit'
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
                          <div style={{ fontWeight: '700', fontSize: '18px', color: '#1f2937', marginBottom: '4px' }}>
                            {review.userName}
                          </div>
                          <div style={{ fontSize: '14px', color: '#6b7280' }}>
                            {formatDate(review.createdAt)}
                          </div>
                        </div>
                        
                        {/* Кнопки редактирования и удаления */}
                        <div style={{ display: 'flex', gap: '8px' }}>
                          {review.canEdit && (
                            <button
                              onClick={() => handleEditReview(review)}
                              style={{
                                background: '#f3f4f6',
                                border: 'none',
                                borderRadius: '8px',
                                padding: '8px 12px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                transition: 'all 0.3s'
                              }}
                              onMouseEnter={(e) => e.target.style.background = '#e5e7eb'}
                              onMouseLeave={(e) => e.target.style.background = '#f3f4f6'}
                            >
                              <Edit style={{ width: '16px', height: '16px', color: '#6b7280' }} />
                            </button>
                          )}
                          
                          {/* ✅ Кнопка удаления ТОЛЬКО для админов */}
                          {review.canDelete && (
                            <button
                              onClick={() => handleDeleteReview(review._id)}
                              style={{
                                background: '#fee2e2',
                                border: 'none',
                                borderRadius: '8px',
                                padding: '8px 12px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                transition: 'all 0.3s'
                              }}
                              onMouseEnter={(e) => e.target.style.background = '#fecaca'}
                              onMouseLeave={(e) => e.target.style.background = '#fee2e2'}
                            >
                              <Trash2 style={{ width: '16px', height: '16px', color: '#dc2626' }} />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Сервис */}
                      <div style={{
                        display: 'inline-block',
                        background: '#f3e8ff',
                        color: '#7c3aed',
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
                        color: '#374151',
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