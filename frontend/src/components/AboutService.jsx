import React, { useState, useEffect } from 'react';
import { ArrowLeft, Zap, Shield, CheckCircle, Users, Award, Cpu, Globe, FileText, Download } from 'lucide-react';

const AboutService = ({ onBack }) => {
  const [fileVersions, setFileVersions] = useState({});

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

  // ✅ Загружаем версии файлов при монтировании
  useEffect(() => {
    const loadVersions = async () => {
      try {
        const API_BASE = process.env.REACT_APP_API_URL.replace('/api', '');
        const response = await fetch(`${API_BASE}/api/documents/versions`);
        const data = await response.json();
        
        if (data.success && data.versions) {
          setFileVersions(data.versions);
          console.log('✅ Версии файлов загружены:', data.versions);
        }
      } catch (error) {
        console.error('❌ Ошибка загрузки версий:', error);
        // Fallback - используем timestamp
        setFileVersions({
          'terms.pdf': Date.now(),
          'politica.pdf': Date.now()
        });
      }
    };

    loadVersions();
  }, []);

  // ✅ Формируем URL с версионированием
  const API_BASE = process.env.REACT_APP_API_URL.replace('/api', '');
  
  const documents = [
    {
      title: 'Пользовательское соглашение',
      description: 'Условия использования сервиса',
      filename: 'terms.pdf',
      url: `${API_BASE}/documents/terms.pdf?v=${fileVersions['terms.pdf'] || Date.now()}`,
      icon: <FileText />
    },
    {
      title: 'Политика конфиденциальности',
      description: 'Защита ваших персональных данных',
      filename: 'politica.pdf',
      url: `${API_BASE}/documents/politica.pdf?v=${fileVersions['politica.pdf'] || Date.now()}`,
      icon: <Shield />
    }
  ];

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
              <a
                key={idx}
                href={doc.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  backgroundColor: 'white',
                  borderRadius: '16px',
                  padding: '32px',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
                  transition: 'all 0.3s',
                  border: '2px solid transparent',
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'block'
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
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AboutService;