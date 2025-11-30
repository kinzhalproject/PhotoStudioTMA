import React, { useState } from 'react';
import apiService from '../services/api.service';

const BroadcastPanel = ({ onBack }) => {
  const [broadcastType, setBroadcastType] = useState('all');
  const [message, setMessage] = useState('');
  const [userIds, setUserIds] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleSend = async () => {
    try {
      setLoading(true);
      setError(null);
      setResult(null);

      // Валидация
      if (!message.trim()) {
        setError('Сообщение не может быть пустым');
        setLoading(false);
        return;
      }

      if (message.length > 4096) {
        setError('Сообщение слишком длинное (максимум 4096 символов)');
        setLoading(false);
        return;
      }

      if (broadcastType === 'users') {
        const ids = userIds
          .split(',')
          .map(id => parseInt(id.trim()))
          .filter(id => !isNaN(id));

        if (ids.length === 0) {
          setError('Укажите хотя бы один Telegram ID');
          setLoading(false);
          return;
        }

        // Отправляем рассылку определённым пользователям
        const response = await apiService.sendBroadcast({
          type: 'users',
          userIds: ids,
          message: message.trim()
        });

        if (response.success) {
          setResult(response);
          setMessage('');
          setUserIds('');
        } else {
          setError(response.error || 'Ошибка отправки');
        }
      } else {
        // Отправляем рассылку всем
        const response = await apiService.sendBroadcast({
          type: 'all',
          message: message.trim()
        });

        if (response.success) {
          setResult(response);
          setMessage('');
        } else {
          setError(response.error || 'Ошибка отправки');
        }
      }
    } catch (err) {
      setError(err.message || 'Ошибка при отправке рассылки');
      console.error('Broadcast error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: '20px 0' }}>
      {/* Header */}
      <div style={{
        backgroundColor: 'rgba(255,255,255,0.95)',
        padding: '20px',
        display: 'flex',
        alignItems: 'center',
        gap: '15px',
        marginBottom: '20px'
      }}>
        <button
          onClick={onBack}
          style={{
            background: 'none',
            border: 'none',
            fontSize: '24px',
            cursor: 'pointer',
            padding: 0
          }}
        >
          ←
        </button>
        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 'bold', color: '#1f2937' }}>
          📢 Рассылка сообщений
        </h1>
      </div>

      <div style={{ padding: '0 20px 40px 20px', maxWidth: '800px', margin: '0 auto' }}>
        {/* Main Panel */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
          marginBottom: '20px'
        }}>
          <h2 style={{ margin: '0 0 24px 0', fontSize: '20px', fontWeight: 'bold', color: '#1f2937' }}>
            Выберите тип рассылки
          </h2>

          {/* Radio Buttons */}
          <div style={{ display: 'flex', gap: '20px', marginBottom: '24px' }}>
            <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', gap: '8px' }}>
              <input
                type="radio"
                value="all"
                checked={broadcastType === 'all'}
                onChange={(e) => setBroadcastType(e.target.value)}
                style={{ cursor: 'pointer' }}
              />
              <span style={{ fontSize: '16px', color: '#1f2937' }}>📢 Всем пользователям</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', gap: '8px' }}>
              <input
                type="radio"
                value="users"
                checked={broadcastType === 'users'}
                onChange={(e) => setBroadcastType(e.target.value)}
                style={{ cursor: 'pointer' }}
              />
              <span style={{ fontSize: '16px', color: '#1f2937' }}>👤 Конкретным пользователям</span>
            </label>
          </div>

          {/* User IDs Input (conditional) */}
          {broadcastType === 'users' && (
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#1f2937' }}>
                Telegram ID пользователей (через запятую)
              </label>
              <textarea
                value={userIds}
                onChange={(e) => setUserIds(e.target.value)}
                placeholder="123456789, 987654321, 555555555"
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontFamily: 'monospace',
                  boxSizing: 'border-box',
                  resize: 'vertical',
                  minHeight: '80px'
                }}
              />
              <p style={{ fontSize: '12px', color: '#7f8c8d', margin: '8px 0 0 0' }}>
                Введите ID через запятую. Максимум 100 пользователей за раз.
              </p>
            </div>
          )}

          {/* Message Input */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#1f2937' }}>
              Сообщение
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Введите сообщение (поддерживает HTML: <b>жирный</b>, <i>курсив</i>)"
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '14px',
                boxSizing: 'border-box',
                resize: 'vertical',
                minHeight: '150px',
                fontFamily: 'Arial, sans-serif'
              }}
            />
            <p style={{ fontSize: '12px', color: '#7f8c8d', margin: '8px 0 0 0' }}>
              {message.length} / 4096 символов
            </p>
            <div style={{ fontSize: '12px', color: '#7f8c8d', marginTop: '8px' }}>
              📝 Поддерживается HTML: &lt;b&gt;жирный&lt;/b&gt;, &lt;i&gt;курсив&lt;/i&gt;, &lt;a href="url"&gt;ссылка&lt;/a&gt;
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div style={{
              padding: '12px',
              backgroundColor: '#fee2e2',
              border: '1px solid #fca5a5',
              borderRadius: '8px',
              color: '#991b1b',
              marginBottom: '20px',
              fontSize: '14px'
            }}>
              ❌ {error}
            </div>
          )}

          {/* Send Button */}
          <button
            onClick={handleSend}
            disabled={loading}
            style={{
              width: '100%',
              padding: '14px',
              backgroundColor: loading ? '#a0aec0' : '#667eea',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              transition: 'all 0.3s'
            }}
          >
            {loading ? '⏳ Отправка...' : '📤 Отправить рассылку'}
          </button>
        </div>

        {/* Result Panel */}
        {result && (
          <div style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
            borderLeft: '4px solid #2ecc71'
          }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: 'bold', color: '#065f46' }}>
              ✅ Рассылка успешно отправлена!
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
              <div>
                <p style={{ margin: '0 0 4px 0', color: '#7f8c8d', fontSize: '14px' }}>Всего:</p>
                <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold', color: '#1f2937' }}>
                  {result.total}
                </p>
              </div>
              <div>
                <p style={{ margin: '0 0 4px 0', color: '#7f8c8d', fontSize: '14px' }}>Отправлено:</p>
                <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold', color: '#2ecc71' }}>
                  {result.sent}
                </p>
              </div>
              <div>
                <p style={{ margin: '0 0 4px 0', color: '#7f8c8d', fontSize: '14px' }}>Ошибок:</p>
                <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold', color: '#e74c3c' }}>
                  {result.failed}
                </p>
              </div>
              <div>
                <p style={{ margin: '0 0 4px 0', color: '#7f8c8d', fontSize: '14px' }}>Время:</p>
                <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold', color: '#3498db' }}>
                  {result.duration}
                </p>
              </div>
            </div>

            {result.blocked > 0 && (
              <div style={{ marginTop: '16px', padding: '12px', backgroundColor: '#fef3c7', borderRadius: '8px', color: '#92400e', fontSize: '14px' }}>
                ⚠️ Заблокировано ботом: <strong>{result.blocked}</strong>
              </div>
            )}

            <button
              onClick={() => {
                setResult(null);
                setMessage('');
                setUserIds('');
              }}
              style={{
                marginTop: '16px',
                width: '100%',
                padding: '12px',
                backgroundColor: '#f3f4f6',
                color: '#1f2937',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              📝 Новая рассылка
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default BroadcastPanel;
