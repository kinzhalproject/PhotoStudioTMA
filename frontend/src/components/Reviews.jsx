import React, { useState } from 'react';
import { ArrowLeft, Star, Calendar, ThumbsUp, Send } from 'lucide-react';

const Reviews = ({ onBack }) => {
  const [reviews, setReviews] = useState([
    { 
      name: 'Анна М.', 
      rating: 5, 
      text: 'Невероятный сервис! Оживила старые фото бабушки, результат превзошел все ожидания! Качество видео просто потрясающее, а скорость обработки удивила. Теперь у нас есть живые воспоминания о родных людях.', 
      date: '15.10.2025',
      avatar: '👩‍💼',
      service: 'Оживление фото'
    },
    { 
      name: 'Дмитрий К.', 
      rating: 5, 
      text: 'Использую для работы в дизайн-студии. Качество реставрации на высоте, быстро и удобно. Клиенты в восторге от результатов. Особенно впечатляет работа с поврежденными старыми фотографиями.', 
      date: '12.10.2025',
      avatar: '👨‍💻',
      service: 'Реставрация фото'
    },
    { 
      name: 'Елена В.', 
      rating: 4, 
      text: 'Отличное качество обработки, хотелось бы больше бесплатных рублей при регистрации. В целом сервисом довольна, использую регулярно для семейных фотографий. Интерфейс простой и понятный.', 
      date: '08.10.2025',
      avatar: '👩‍🎨',
      service: 'Оба сервиса'
    },
    { 
      name: 'Игорь С.', 
      rating: 5, 
      text: 'Kling Elements просто волшебство! Фотографии действительно оживают! Показал друзьям - все в шоке от качества. Планирую обработать весь семейный архив. Рекомендую всем!', 
      date: '05.10.2025',
      avatar: '👨‍🔬',
      service: 'Оживление фото'
    },
    { 
      name: 'Мария П.', 
      rating: 5, 
      text: 'Восстановила фото прадедушки военного времени. Результат просто фантастический! Даже мелкие детали прорисованы четко. Очень благодарна за возможность сохранить семейную историю.', 
      date: '03.10.2025',
      avatar: '👵',
      service: 'Реставрация фото'
    },
    { 
      name: 'Алексей Р.', 
      rating: 5, 
      text: 'Пользуюсь уже несколько месяцев. Качество только улучшается! Поддержка отвечает быстро, цены адекватные. Особенно нравится, что можно обрабатывать фото прямо в телеграме.', 
      date: '01.10.2025',
      avatar: '👨‍⚕️',
      service: 'Все сервисы'
    }
  ]);

  const [formData, setFormData] = useState({
    name: '',
    rating: 5,
    text: '',
    service: 'Оба сервиса'
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.text.trim()) {
      alert('Пожалуйста, заполните все поля');
      return;
    }

    setIsSubmitting(true);
    
    setTimeout(() => {
      const newReview = {
        ...formData,
        date: new Date().toLocaleDateString('ru-RU'),
        avatar: '😊'
      };
      
      setReviews([newReview, ...reviews]);
      setFormData({
        name: '',
        rating: 5,
        text: '',
        service: 'Оба сервиса'
      });
      setIsSubmitting(false);
      alert('Спасибо за ваш отзыв!');
    }, 500);
  };

  const averageRating = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #faf5ff 0%, #eff6ff 50%, #fce7f3 100%)', padding: '20px' }}>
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

        <div style={{ textAlign: 'center', marginBottom: '60px' }}>
          <h1 style={{ fontSize: '42px', fontWeight: 'bold', color: '#1f2937', marginBottom: '16px' }}>
            Отзывы Пользователей
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', gap: '4px', color: '#eab308' }}>
              {[1,2,3,4,5].map(i => (
                <Star 
                  key={i} 
                  fill={i <= Math.round(averageRating) ? "currentColor" : "none"} 
                  style={{ width: '32px', height: '32px' }} 
                />
              ))}
            </div>
            <span style={{ color: '#1f2937', fontWeight: '700', fontSize: '24px' }}>
              {averageRating.toFixed(1)} из 5
            </span>
          </div>
          <p style={{ color: '#6b7280', fontSize: '18px' }}>
            Более 10,000 довольных клиентов доверяют нашему сервису
          </p>
        </div>

        <div style={{
          backgroundColor: 'white',
          borderRadius: '20px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
          padding: '40px',
          marginBottom: '60px',
          border: '2px solid #e5e7eb'
        }}>
          <h2 style={{ fontSize: '28px', fontWeight: 'bold', color: '#1f2937', marginBottom: '32px', textAlign: 'center' }}>
            Поделитесь вашим отзывом
          </h2>
          
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '24px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', '@media (max-width: 768px)': { gridTemplateColumns: '1fr' } }}>
              <div>
                <label style={{ display: 'block', fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                  Ваше имя *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Введите ваше имя"
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '2px solid #e5e7eb',
                    fontSize: '16px',
                    fontFamily: 'inherit',
                    transition: 'border-color 0.3s',
                    boxSizing: 'border-box'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#a855f7'}
                  onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                  Оценка *
                </label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '4px', cursor: 'pointer' }}>
                    {[1, 2, 3, 4, 5].map(i => (
                      <Star
                        key={i}
                        onClick={() => setFormData({ ...formData, rating: i })}
                        fill={i <= formData.rating ? '#eab308' : 'none'}
                        stroke={i <= formData.rating ? '#eab308' : '#D1D5DB'}
                        style={{ width: '28px', height: '28px', cursor: 'pointer' }}
                      />
                    ))}
                  </div>
                  <span style={{ color: '#6b7280', fontWeight: '600' }}>{formData.rating}/5</span>
                </div>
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
                <option>Оживление фото</option>
                <option>Реставрация фото</option>
                <option>Оба сервиса</option>
                <option>Все сервисы</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                Ваш отзыв *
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
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                backgroundColor: isSubmitting ? '#d1d5db' : 'linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                padding: '16px 32px',
                fontSize: '18px',
                fontWeight: '700',
                cursor: isSubmitting ? 'default' : 'pointer',
                transition: 'all 0.3s',
                opacity: isSubmitting ? 0.7 : 1
              }}
              onMouseEnter={(e) => !isSubmitting && (e.target.style.transform = 'translateY(-2px)', e.target.style.boxShadow = '0 8px 16px rgba(168, 85, 247, 0.4)')}
              onMouseLeave={(e) => !isSubmitting && (e.target.style.transform = 'translateY(0)', e.target.style.boxShadow = 'none')}
            >
              <Send style={{ width: '20px', height: '20px' }} />
              {isSubmitting ? 'Отправка...' : 'Отправить отзыв'}
            </button>
          </form>
        </div>

        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', 
          gap: '24px', 
          marginBottom: '60px' 
        }}>
          {reviews.map((review, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: 'white',
                borderRadius: '20px',
                boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
                padding: '32px',
                border: '2px solid #e5e7eb',
                transition: 'all 0.3s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#a855f7';
                e.currentTarget.style.transform = 'translateY(-4px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#e5e7eb';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
                <div style={{ fontSize: '48px', lineHeight: '1' }}>{review.avatar}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ fontWeight: 'bold', color: '#1f2937', fontSize: '20px' }}>{review.name}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '14px', color: '#6b7280' }}>
                      <Calendar style={{ width: '16px', height: '16px' }} />
                      {review.date}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '4px', marginBottom: '8px' }}>
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        style={{ width: '18px', height: '18px' }}
                        fill={i < review.rating ? "#eab308" : "none"}
                        stroke={i < review.rating ? "#eab308" : "#D1D5DB"}
                      />
                    ))}
                  </div>
                  <div style={{
                    backgroundColor: '#f3f4f6',
                    color: '#4b5563',
                    padding: '6px 12px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: '600',
                    display: 'inline-block'
                  }}>
                    {review.service}
                  </div>
                </div>
              </div>
              <p style={{ color: '#374151', lineHeight: '1.6', fontSize: '16px', marginBottom: '16px' }}>
                {review.text}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#10b981' }}>
                <ThumbsUp style={{ width: '18px', height: '18px' }} />
                <span style={{ fontSize: '14px', fontWeight: '600' }}>Рекомендует сервис</span>
              </div>
            </div>
          ))}
        </div>

        <div style={{
          background: 'linear-gradient(135deg, #eab308 0%, #f59e0b 100%)',
          color: 'white',
          borderRadius: '20px',
          padding: '50px',
          textAlign: 'center'
        }}>
          <Star style={{ width: '64px', height: '64px', margin: '0 auto 20px' }} />
          <h3 style={{ fontSize: '32px', fontWeight: 'bold', marginBottom: '16px' }}>Присоединяйтесь к нам!</h3>
          <p style={{ fontSize: '20px', opacity: 0.9 }}>
            Станьте частью нашего сообщества довольных пользователей
          </p>
        </div>
      </div>
    </div>
  );
};

export default Reviews;