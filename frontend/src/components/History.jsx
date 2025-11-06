import React, { useState, useEffect } from 'react';
import { History as HistoryIcon, Clock, CheckCircle, XCircle, AlertTriangle, Download, Loader, ChevronDown, ChevronUp, X, Image as ImageIcon, Video, Zap } from 'lucide-react';
import apiService from '../services/api.service';

const History = ({ onBack, tg }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [stats, setStats] = useState(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    loadHistory();
    loadStats();
  }, []);

  const loadHistory = async (append = false) => {
    try {
      setLoading(true);
      const skip = append ? history.length : 0;
      const response = await apiService.getHistory(20, skip);
      
      if (response.success) {
        if (append) {
          setHistory([...history, ...response.data]);
        } else {
          setHistory(response.data);
        }
        setHasMore(response.pagination.hasMore);
      }
    } catch (err) {
      console.error('Ошибка загрузки истории:', err);
      setError('Не удалось загрузить историю');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const response = await apiService.getHistoryStats();
      if (response.success) {
        setStats(response.data);
      }
    } catch (err) {
      console.error('Ошибка загрузки статистики:', err);
    }
  };

  const loadMore = () => {
    if (!loading && hasMore) {
      loadHistory(true);
    }
  };

  const deleteItem = async (id) => {
    if (tg && tg.showConfirm) {
      tg.showConfirm('Удалить эту запись?', async (confirmed) => {
        if (confirmed) {
          await performDelete(id);
        }
      });
    } else if (window.confirm('Удалить эту запись?')) {
      await performDelete(id);
    }
  };

  const performDelete = async (id) => {
    try {
      const response = await apiService.deleteHistoryItem(id);
      if (response.success) {
        setHistory(history.filter(item => item._id !== id));
        if (tg && tg.showPopup) {
          tg.showPopup({ message: 'Запись удалена' });
        }
      }
    } catch (err) {
      console.error('Ошибка удаления:', err);
      if (tg && tg.showAlert) {
        tg.showAlert('Не удалось удалить запись');
      }
    }
  };

  const getStatusInfo = (status) => {
    switch (status) {
      case 'completed':
        return { icon: CheckCircle, color: 'text-green-500', label: 'Готово' };
      case 'processing':
        return { icon: Loader, color: 'text-blue-500 animate-spin', label: 'Обработка' };
      case 'failed':
        return { icon: XCircle, color: 'text-red-500', label: 'Ошибка' };
      case 'network_error':
        return { icon: AlertTriangle, color: 'text-yellow-500', label: 'Сетевая ошибка' };
      default:
        return { icon: Clock, color: 'text-gray-500', label: 'Ожидание' };
    }
  };

  const getServiceInfo = (service) => {
    switch (service) {
      case 'kling-elements':
        return { icon: Video, label: 'Оживить фото', color: 'bg-purple-100 text-purple-700' };
      case 'flux-kontext':
        return { icon: ImageIcon, label: 'Восстановление фото', color: 'bg-blue-100 text-blue-700' };
      case 'real-esrgan':
        return { icon: Zap, label: 'Улучшение качества', color: 'bg-green-100 text-green-700' };
      default:
        return { icon: ImageIcon, label: service, color: 'bg-gray-100 text-gray-700' };
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);

    if (diff < 60) return 'только что';
    if (diff < 3600) return `${Math.floor(diff / 60)} мин назад`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} ч назад`;
    if (diff < 604800) return `${Math.floor(diff / 86400)} дн назад`;

    return date.toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const downloadResult = async (url, filename) => {
    try {
      if (tg && tg.openLink) {
        tg.openLink(url);
      } else {
        window.open(url, '_blank');
      }
    } catch (err) {
      console.error('Ошибка скачивания:', err);
    }
  };

  if (loading && history.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50 p-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center py-20">
            <Loader className="animate-spin text-purple-600 w-8 h-8" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50 p-4 pb-20">
      <div className="max-w-4xl mx-auto">
        {/* Заголовок */}
        <div className="mb-6">
          <button
            onClick={onBack}
            className="mb-4 flex items-center text-gray-600 hover:text-gray-800 transition-colors"
          >
            <X className="w-5 h-5 mr-2" />
            Назад
          </button>
          
          <div className="flex items-center gap-3 mb-4">
            <HistoryIcon className="w-8 h-8 text-purple-600" />
            <h1 className="text-3xl font-bold text-gray-800">История генераций</h1>
          </div>

          {/* Статистика */}
          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              <div className="bg-white rounded-xl p-4 shadow-sm">
                <div className="text-sm text-gray-600 mb-1">Всего</div>
                <div className="text-2xl font-bold text-gray-800">
                  {(stats.byStatus?.completed || 0) + (stats.byStatus?.failed || 0) + (stats.byStatus?.network_error || 0)}
                </div>
              </div>
              <div className="bg-green-50 rounded-xl p-4 shadow-sm">
                <div className="text-sm text-green-600 mb-1">Успешных</div>
                <div className="text-2xl font-bold text-green-700">{stats.byStatus?.completed || 0}</div>
              </div>
              <div className="bg-red-50 rounded-xl p-4 shadow-sm">
                <div className="text-sm text-red-600 mb-1">Ошибок</div>
                <div className="text-2xl font-bold text-red-700">
                  {(stats.byStatus?.failed || 0) + (stats.byStatus?.network_error || 0)}
                </div>
              </div>
              <div className="bg-purple-50 rounded-xl p-4 shadow-sm">
                <div className="text-sm text-purple-600 mb-1">Потрачено</div>
                <div className="text-2xl font-bold text-purple-700">{stats.totalSpent || 0}₽</div>
              </div>
            </div>
          )}
        </div>

        {/* Список истории */}
        <div className="space-y-3">
          {history.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl shadow-sm">
              <HistoryIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">История пуста</p>
              <p className="text-gray-400 text-sm mt-2">Ваши генерации будут сохранены здесь</p>
            </div>
          ) : (
            history.map((item) => {
              const statusInfo = getStatusInfo(item.status);
              const serviceInfo = getServiceInfo(item.service);
              const StatusIcon = statusInfo.icon;
              const ServiceIcon = serviceInfo.icon;
              const isExpanded = expandedId === item._id;

              return (
                <div
                  key={item._id}
                  className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow"
                >
                  <div
                    className="p-4 cursor-pointer"
                    onClick={() => setExpandedId(isExpanded ? null : item._id)}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg ${serviceInfo.color}`}>
                        <ServiceIcon className="w-5 h-5" />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-gray-800">{serviceInfo.label}</span>
                          <div className="flex items-center gap-2">
                            <StatusIcon className={`w-4 h-4 ${statusInfo.color}`} />
                            {isExpanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                          </div>
                        </div>
                        
                        <p className="text-sm text-gray-600 truncate mb-2">{item.prompt}</p>
                        
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span>{formatDate(item.createdAt)}</span>
                          <span className="font-medium">{item.cost}₽</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Развернутая информация */}
                  {isExpanded && (
                    <div className="px-4 pb-4 border-t border-gray-100 pt-4 space-y-3">
                      {/* Промпт */}
                      <div>
                        <div className="text-xs font-medium text-gray-500 mb-1">Промпт:</div>
                        <div className="text-sm text-gray-800">{item.prompt}</div>
                      </div>

                      {/* Результат */}
                      {item.status === 'completed' && item.result?.url && (
                        <div>
                          <div className="text-xs font-medium text-gray-500 mb-2">Результат:</div>
                          <div className="relative rounded-lg overflow-hidden bg-gray-100">
                            {item.service === 'kling-elements' ? (
                              <video
                                src={item.result.url}
                                controls
                                className="w-full"
                                poster={item.result.thumbnail}
                              />
                            ) : (
                              <img
                                src={item.result.url}
                                alt="Результат"
                                className="w-full"
                              />
                            )}
                          </div>
                          <button
                            onClick={() => downloadResult(item.result.url, `result_${item._id}`)}
                            className="mt-2 w-full flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                          >
                            <Download className="w-4 h-4" />
                            Скачать
                          </button>
                        </div>
                      )}

                      {/* Ошибка */}
                      {(item.status === 'failed' || item.status === 'network_error') && item.error && (
                        <div>
                          <div className="text-xs font-medium text-gray-500 mb-1">Ошибка:</div>
                          <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
                            {item.error.message}
                          </div>
                          {item.status === 'network_error' && (
                            <div className="mt-2 text-xs text-gray-600 bg-yellow-50 p-3 rounded-lg">
                              ⚠️ Это была сетевая ошибка. Результат мог быть готов, но не дошел до вас. Проверьте бот Telegram - мы отправим результат туда.
                            </div>
                          )}
                          <button
                            onClick={() => deleteItem(item._id)}
                            className="mt-2 text-sm text-red-600 hover:text-red-700 font-medium"
                          >
                            Удалить запись
                          </button>
                        </div>
                      )}

                      {/* Детали */}
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <span className="text-gray-500">Статус:</span>
                          <span className="ml-2 font-medium text-gray-800">{statusInfo.label}</span>
                        </div>
                        {item.processingTime && (
                          <div>
                            <span className="text-gray-500">Время:</span>
                            <span className="ml-2 font-medium text-gray-800">{item.processingTime}с</span>
                          </div>
                        )}
                        <div>
                          <span className="text-gray-500">ID:</span>
                          <span className="ml-2 font-mono text-gray-800">{item._id.slice(-8)}</span>
                        </div>
                        {item.result?.requestId && (
                          <div>
                            <span className="text-gray-500">Request:</span>
                            <span className="ml-2 font-mono text-gray-800">{item.result.requestId.slice(0, 8)}...</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Кнопка "Загрузить еще" */}
        {hasMore && history.length > 0 && (
          <button
            onClick={loadMore}
            disabled={loading}
            className="mt-6 w-full py-3 bg-white text-purple-600 rounded-xl font-medium hover:bg-purple-50 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader className="animate-spin w-5 h-5" />
                Загрузка...
              </>
            ) : (
              'Загрузить еще'
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default History;
