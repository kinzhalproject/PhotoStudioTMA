import React from 'react';
import { ArrowLeft, Zap, Shield, CheckCircle, Users, Award, Cpu, Globe, FileText, Download } from 'lucide-react';

const AboutService = ({ onBack }) => {
  const features = [
    {
      icon: <Zap style={{ width: '48px', height: '48px' }} />,
      title: 'Быстро',
      description: 'Обработка изображений за 30-120 секунд',
      color: '#eab308'
    },
    {
      icon: <Shield style={{ width: '48px', height: '48px' }} />,
      title: 'Безопасно',
      description: 'Все файлы защищены 256-битным шифрованием',
      color: '#10b981'
    },
    {
      icon: <CheckCircle style={{ width: '48px', height: '48px' }} />,
      title: 'Качественно',
      description: 'Используем лучшие AI модели мирового уровня',
      color: '#3b82f6'
    }
  ];

  const stats = [
    { icon: <Users />, number: '10,000+', label: 'Довольных клиентов' },
    { icon: <Award />, number: '50,000+', label: 'Обработанных фото' },
    { icon: <Cpu />, number: '99.9%', label: 'Время работы сервиса' },
    { icon: <Globe />, number: '24/7', label: 'Круглосуточная работа' }
  ];

  // ✅ Документы в формате PDF
  const documents = [
    {
      title: 'Пользовательское соглашение',
      description: 'Условия использования сервиса',
      filename: 'terms.pdf',
      url: `${process.env.REACT_APP_API_URL.replace('/api', '')}/documents/terms.pdf`,
      icon: <FileText />
    },
    {
      title: 'Политика конфиденциальности',
      description: 'Защита ваших персональных данных',
      filename: 'politica.pdf',
      url: `${process.env.REACT_APP_API_URL.replace('/api', '')}/documents/politica.pdf`,
      icon: <Shield />
    }
  ];

  // ✅ Обработчик скачивания через downloadFile API
  const handleDownload = async (doc) => {
    const tg = window.Telegram?.WebApp;
    
    console.log('📄 Попытка скачать документ:', doc.filename);
    console.log('🔗 URL:', doc.url);
    
    try {
      // ✅ Используем downloadFile API для Telegram
      if (tg && tg.downloadFile) {
        console.log('📱 Скачивание через Telegram downloadFile API');
        
        tg.downloadFile({
          url: doc.url,
          file_name: doc.filename
        }, (result) => {
          if (result) {
            console.log('✅ Файл скачан успешно');
            if (tg.showAlert) {
              tg.showAlert('✅ Документ скачан!');
            }
          } else {
            console.log('❌ Скачивание отменено пользователем');
          }
        });
      } else {
        // ✅ Fallback для веб-версии - просто скачать
        console.log('🌐 Скачивание в браузере');
        
        const link = document.createElement('a');
        link.href = doc.url;
        link.download = doc.filename;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (error) {
      console.error('❌ Ошибка скачивания:', error);
      
      // Последний fallback - открыть в новой вкладке
      window.open(doc.url, '_blank');
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #faf5ff 0%, #eff6ff 50%, #fce7f3 100%)', padding: '20px' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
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

        <div style={{ marginBottom: '60px' }}>
          <h2 style={{ fontSize: '32px', fontWeight: 'bold', color: '#1f2937', textAlign: 'center', marginBottom: '40px' }}>
            Статистика Сервиса
          </h2>
          <div style={{ 
            backgroundColor: 'white', 
            borderRadius: '20px', 
            boxShadow: '0 8px 32px rgba(0,0,0,0.12)', 
            padding: '60px' 
          }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '40px' }}>
              {stats.map((stat, idx) => (
                <div key={idx} style={{ textAlign: 'center' }}>
                  <div style={{ color: '#a855f7', marginBottom: '16px', display: 'flex', justifyContent: 'center' }}>
                    {React.cloneElement(stat.icon, { style: { width: '40px', height: '40px' } })}
                  </div>
                  <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#1f2937', marginBottom: '8px' }}>
                    {stat.number}
                  </div>
                  <div style={{ color: '#6b7280', fontSize: '16px' }}>
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ marginBottom: '40px' }}>
          <h2 style={{ fontSize: '32px', fontWeight: 'bold', color: '#1f2937', textAlign: 'center', marginBottom: '40px' }}>
            Документы
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
            {documents.map((doc, idx) => (
              <div
                key={idx}
                onClick={() => handleDownload(doc)}
                style={{
                  backgroundColor: 'white',
                  borderRadius: '16px',
                  padding: '32px',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
                  transition: 'all 0.3s',
                  border: '2px solid transparent',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.boxShadow = '0 8px 24px rgba(168,85,247,0.2)';
                  e.currentTarget.style.borderColor = '#a855f7';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.08)';
                  e.currentTarget.style.borderColor = 'transparent';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
                  <div style={{ 
                    backgroundColor: '#f3e8ff', 
                    borderRadius: '12px', 
                    padding: '12px',
                    color: '#a855f7',
                    flexShrink: 0
                  }}>
                    {React.cloneElement(doc.icon, { style: { width: '32px', height: '32px' } })}
                  </div>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ 
                      fontSize: '20px', 
                      fontWeight: '600', 
                      color: '#1f2937', 
                      marginBottom: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}>
                      {doc.title}
                      <Download style={{ width: '18px', height: '18px', color: '#9ca3af' }} />
                    </h3>
                    <p style={{ color: '#6b7280', fontSize: '14px', lineHeight: '1.5' }}>
                      {doc.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AboutService;