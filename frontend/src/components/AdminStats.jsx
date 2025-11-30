import React, { useState, useEffect } from 'react';
import apiService from '../services/api.service';
import { ChevronLeft, Users, TrendingUp, Activity, UserPlus } from 'lucide-react';

const AdminStats = ({ onBack, tg, onSelectBroadcast }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      const response = await apiService.getAdminStats();
      if (response.success) {
        setStats(response.stats);
        setError(null);
      } else {
        setError(response.error || 'Failed to load stats');
      }
    } catch (err) {
      setError(err.message || 'Error loading statistics');
      console.error('Admin stats error:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('ru-RU', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatMoney = (amount) => {
    return `${Math.round(amount)} ₽`;
  };

  if (loading) {
    return (
      <div style={{ padding: '20px' }}>
        <div style={{ textAlign: 'center', paddingTop: '40px' }}>
          <div style={{ fontSize: '48px', marginBottom: '20px' }}>⏳</div>
          <p>Загрузка статистики...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '20px' }}>
        <div style={{ textAlign: 'center', paddingTop: '40px' }}>
          <div style={{ fontSize: '48px', marginBottom: '20px' }}>❌</div>
          <p>{error}</p>
          <button
            onClick={onBack}
            style={{
              marginTop: '20px',
              padding: '10px 20px',
              backgroundColor: '#e74c3c',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer'
            }}
          >
            Вернуться
          </button>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <p>Нет данных</p>
      </div>
    );
  }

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
          📊 Админ-панель
        </h1>
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex',
        gap: '10px',
        padding: '0 20px 20px 20px',
        overflowX: 'auto'
      }}>
        {['overview', 'users', 'transactions', 'new_users', 'broadcast'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '10px 16px',
              borderRadius: '20px',
              border: 'none',
              backgroundColor: activeTab === tab ? 'white' : 'rgba(255,255,255,0.5)',
              color: activeTab === tab ? '#667eea' : 'rgba(255,255,255,0.8)',
              fontWeight: activeTab === tab ? 'bold' : 'normal',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.3s'
            }}
          >
            {tab === 'overview' && '📈 Обзор'}
            {tab === 'users' && '👥 Пользователи'}
            {tab === 'transactions' && '💳 Действия'}
            {tab === 'new_users' && '✨ Новые'}
            {tab === 'broadcast' && '📢 Рассылка'}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ padding: '0 20px 40px 20px', maxWidth: '1200px', margin: '0 auto' }}>
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div>
            {/* KPIs */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
              gap: '15px',
              marginBottom: '30px'
            }}>
              {/* Total Users */}
              <div style={{
                backgroundColor: 'white',
                borderRadius: '16px',
                padding: '24px',
                boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                borderLeft: '4px solid #3498db'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <p style={{ color: '#7f8c8d', margin: '0 0 8px 0', fontSize: '14px' }}>Всего пользователей</p>
                    <h3 style={{ margin: 0, fontSize: '32px', fontWeight: 'bold', color: '#3498db' }}>
                      {stats.users?.total || 0}
                    </h3>
                  </div>
                  <div style={{ fontSize: '48px' }}>👥</div>
                </div>
              </div>

              {/* Active Users */}
              <div style={{
                backgroundColor: 'white',
                borderRadius: '16px',
                padding: '24px',
                boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                borderLeft: '4px solid #2ecc71'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <p style={{ color: '#7f8c8d', margin: '0 0 8px 0', fontSize: '14px' }}>Активных пользователей</p>
                    <h3 style={{ margin: 0, fontSize: '32px', fontWeight: 'bold', color: '#2ecc71' }}>
                      {stats.users?.active || 0}
                    </h3>
                  </div>
                  <div style={{ fontSize: '48px' }}>✅</div>
                </div>
              </div>

              {/* New Users Last 7 Days */}
              <div style={{
                backgroundColor: 'white',
                borderRadius: '16px',
                padding: '24px',
                boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                borderLeft: '4px solid #f39c12'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <p style={{ color: '#7f8c8d', margin: '0 0 8px 0', fontSize: '14px' }}>Новых за 7 дней</p>
                    <h3 style={{ margin: 0, fontSize: '32px', fontWeight: 'bold', color: '#f39c12' }}>
                      {stats.users?.newLast7Days || 0}
                    </h3>
                  </div>
                  <div style={{ fontSize: '48px' }}>🆕</div>
                </div>
              </div>

              {/* Blocked Users */}
              <div style={{
                backgroundColor: 'white',
                borderRadius: '16px',
                padding: '24px',
                boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                borderLeft: '4px solid #e74c3c'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <p style={{ color: '#7f8c8d', margin: '0 0 8px 0', fontSize: '14px' }}>Заблокировано</p>
                    <h3 style={{ margin: 0, fontSize: '32px', fontWeight: 'bold', color: '#e74c3c' }}>
                      {stats.users?.blocked || 0}
                    </h3>
                  </div>
                  <div style={{ fontSize: '48px' }}>🚫</div>
                </div>
              </div>
            </div>

            {/* Revenue Stats */}
            <div style={{
              backgroundColor: 'white',
              borderRadius: '16px',
              padding: '24px',
              boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
              marginBottom: '30px'
            }}>
              <h3 style={{ margin: '0 0 20px 0', fontSize: '20px', fontWeight: 'bold', color: '#1f2937' }}>
                💰 Финансовая статистика
              </h3>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '20px'
              }}>
                <div>
                  <p style={{ color: '#7f8c8d', margin: '0 0 8px 0', fontSize: '14px' }}>Общий доход</p>
                  <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold', color: '#2ecc71' }}>
                    {formatMoney(stats.revenue?.totalRevenue || 0)}
                  </p>
                </div>
                <div>
                  <p style={{ color: '#7f8c8d', margin: '0 0 8px 0', fontSize: '14px' }}>Затраты на AI</p>
                  <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold', color: '#e74c3c' }}>
                    {formatMoney(stats.revenue?.totalUsageCost || 0)}
                  </p>
                </div>
                <div>
                  <p style={{ color: '#7f8c8d', margin: '0 0 8px 0', fontSize: '14px' }}>Чистая прибыль</p>
                  <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold', color: '#f39c12' }}>
                    {formatMoney(stats.revenue?.netProfit || 0)}
                  </p>
                </div>
              </div>
            </div>

            {/* Services Usage */}
            <div style={{
              backgroundColor: 'white',
              borderRadius: '16px',
              padding: '24px',
              boxShadow: '0 8px 24px rgba(0,0,0,0.12)'
            }}>
              <h3 style={{ margin: '0 0 20px 0', fontSize: '20px', fontWeight: 'bold', color: '#1f2937' }}>
                🤖 Использование услуг
              </h3>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '15px'
              }}>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ fontSize: '32px', margin: 0 }}>🎬</p>
                  <p style={{ color: '#7f8c8d', margin: '8px 0 0 0', fontSize: '14px' }}>Kling Elements</p>
                  <p style={{ margin: '8px 0 0 0', fontSize: '20px', fontWeight: 'bold' }}>
                    {stats.services?.klingElements || 0}
                  </p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ fontSize: '32px', margin: 0 }}>🎨</p>
                  <p style={{ color: '#7f8c8d', margin: '8px 0 0 0', fontSize: '14px' }}>Flux Kontext</p>
                  <p style={{ margin: '8px 0 0 0', fontSize: '20px', fontWeight: 'bold' }}>
                    {stats.services?.fluxKontext || 0}
                  </p>
                </div>
                
              </div>
            </div>
          </div>
        )}

        {/* USERS TAB */}
        {activeTab === 'users' && (
          <div style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)'
          }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '20px', fontWeight: 'bold', color: '#1f2937' }}>
              📱 Последние активные пользователи
            </h3>
            {stats.recentUsers && stats.recentUsers.length > 0 ? (
              <div style={{ overflowX: 'auto' }}>
                <table style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '14px'
                }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #ecf0f1' }}>
                      <th style={{ padding: '12px', textAlign: 'left', fontWeight: 'bold', color: '#7f8c8d' }}>
                        Пользователь
                      </th>
                      <th style={{ padding: '12px', textAlign: 'left', fontWeight: 'bold', color: '#7f8c8d' }}>
                        Баланс
                      </th>
                      <th style={{ padding: '12px', textAlign: 'left', fontWeight: 'bold', color: '#7f8c8d' }}>
                        Последняя активность
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recentUsers.map((user, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #ecf0f1' }}>
                        <td style={{ padding: '12px' }}>
                          <div>
                            <p style={{ margin: 0, fontWeight: 'bold', color: '#1f2937' }}>
                              {user.firstName} {user.lastName || ''}
                            </p>
                            <p style={{ margin: '4px 0 0 0', color: '#7f8c8d', fontSize: '12px' }}>
                              @{user.username || user.telegramId}
                            </p>
                          </div>
                        </td>
                        <td style={{ padding: '12px', color: '#3498db', fontWeight: 'bold' }}>
                          {formatMoney(user.balance)}
                        </td>
                        <td style={{ padding: '12px', color: '#7f8c8d' }}>
                          {formatDate(user.lastActivity)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ color: '#7f8c8d', textAlign: 'center', padding: '20px' }}>
                Нет данных о пользователях
              </p>
            )}
          </div>
        )}

        {/* TRANSACTIONS TAB */}
        {activeTab === 'transactions' && (
          <div style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)'
          }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '20px', fontWeight: 'bold', color: '#1f2937' }}>
              ⏱️ Последние действия пользователей
            </h3>
            {stats.recentTransactions && stats.recentTransactions.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {stats.recentTransactions.map((tx, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '16px',
                      backgroundColor: '#f8f9fa',
                      borderRadius: '12px',
                      borderLeft: `4px solid ${tx.type === 'usage' ? '#e74c3c' : '#2ecc71'}`
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                      <div style={{ flex: 1 }}>
                        <p style={{ margin: '0 0 4px 0', fontWeight: 'bold', color: '#1f2937' }}>
                          {tx.userId?.firstName || 'Пользователь'} (ID: {tx.telegramId})
                        </p>
                        <p style={{ margin: '4px 0', color: '#7f8c8d', fontSize: '13px' }}>
                          {tx.description}
                        </p>
                        <p style={{ margin: '4px 0 0 0', color: '#95a5a6', fontSize: '12px' }}>
                          {formatDate(tx.createdAt)}
                        </p>
                      </div>
                      <div style={{
                        padding: '8px 12px',
                        backgroundColor: tx.type === 'usage' ? '#ffebee' : '#e8f5e9',
                        color: tx.type === 'usage' ? '#e74c3c' : '#2ecc71',
                        borderRadius: '8px',
                        fontWeight: 'bold',
                        fontSize: '14px'
                      }}>
                        {tx.type === 'usage' ? '−' : '+'} {formatMoney(Math.abs(tx.amount))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: '#7f8c8d', textAlign: 'center', padding: '20px' }}>
                Нет транзакций
              </p>
            )}
          </div>
        )}

        {/* NEW USERS TAB */}
        {activeTab === 'new_users' && (
          <div style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)'
          }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '20px', fontWeight: 'bold', color: '#1f2937' }}>
              ✨ Новые пользователи (впервые открыли бота)
            </h3>
            {stats.newUsers && stats.newUsers.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '15px' }}>
                {stats.newUsers.map((user, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '16px',
                      backgroundColor: '#f0f9ff',
                      borderRadius: '12px',
                      border: '1px solid #bfdbfe'
                    }}
                  >
                    <p style={{ margin: '0 0 8px 0', fontWeight: 'bold', color: '#1f2937', fontSize: '14px' }}>
                      {user.firstName} {user.lastName || ''}
                    </p>
                    <p style={{ margin: '4px 0 0 0', color: '#3b82f6', fontSize: '12px' }}>
                      @{user.username || user.telegramId}
                    </p>
                    <p style={{ margin: '8px 0 0 0', color: '#7f8c8d', fontSize: '12px' }}>
                      Зарегистрирован: {formatDate(user.createdAt)}
                    </p>
                    <p style={{ margin: '4px 0 0 0', color: '#7f8c8d', fontSize: '12px' }}>
                      Баланс: {formatMoney(user.balance)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: '#7f8c8d', textAlign: 'center', padding: '20px' }}>
                Нет новых пользователей
              </p>
            )}
          </div>
        )}

        {/* BROADCAST TAB */}
        {activeTab === 'broadcast' && onSelectBroadcast && (
          <div style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '64px', margin: '20px 0' }}>📢</div>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '20px', fontWeight: 'bold', color: '#1f2937' }}>
              Рассылка сообщений
            </h3>
            <p style={{ color: '#7f8c8d', margin: '0 0 24px 0', lineHeight: '1.6' }}>
              Отправляйте сообщения отдельным пользователям или всему сообществу
            </p>
            <button
              onClick={onSelectBroadcast}
              style={{
                padding: '14px 32px',
                backgroundColor: '#667eea',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: 'bold',
                cursor: 'pointer',
                transition: 'opacity 0.3s'
              }}
              onMouseEnter={(e) => e.target.style.opacity = '0.9'}
              onMouseLeave={(e) => e.target.style.opacity = '1'}
            >
              🚀 Открыть рассылку
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminStats;
