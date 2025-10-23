import React, { useState } from 'react';
import { Upload, Wand2, Download, AlertCircle, CheckCircle, Loader, X, Image as ImageIcon, Lightbulb } from 'lucide-react';
import apiService from '../services/api.service';

const FluxKontext = ({ onBack, tg }) => {
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [options] = useState({
    model: 'pro',
    guidanceScale: 3.5,
    numImages: 1,
    outputFormat: 'jpeg',
    safetyTolerance: 6,
    aspectRatio: '',
    translateInput: true,
    isSync: false
  });

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files).slice(0, 5);
    setFiles(selectedFiles);
    
    const newPreviews = selectedFiles.map(file => URL.createObjectURL(file));
    setPreviews(newPreviews);
    setResult(null);
    setError(null);
  };

  const removeImage = (index) => {
    const newFiles = files.filter((_, i) => i !== index);
    const newPreviews = previews.filter((_, i) => i !== index);
    setFiles(newFiles);
    setPreviews(newPreviews);
  };

  const handleSubmit = async () => {
    if (files.length === 0) {
      setError('Пожалуйста, выберите хотя бы одно изображение');
      return;
    }

    if (!prompt.trim()) {
      setError('Пожалуйста, введите промпт');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    
    try {
      tg?.MainButton.showProgress();
      const response = await apiService.fluxKontext(files, prompt, options);
      
      if (response.success && response.output) {
        setResult(response.output);
        tg?.showAlert('✅ Изображение успешно обработано!');
      } else {
        setError('Ошибка обработки изображения');
      }
    } catch (err) {
      console.error('❌ Ошибка:', err);
      setError(err.message || 'Произошла ошибка при обработке');
      tg?.showAlert('❌ ' + (err.message || 'Ошибка обработки'));
    } finally {
      setLoading(false);
      tg?.MainButton.hideProgress();
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%)',
      paddingBottom: '100px'
    }}>
      {/* Header */}
      <div style={{
        background: 'white',
        borderBottom: '1px solid #e5e7eb',
        padding: '16px 20px',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
      }}>
        <div style={{
          maxWidth: '900px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          gap: '16px'
        }}>
          <button
            onClick={onBack}
            style={{
              background: 'none',
              border: 'none',
              color: '#6b7280',
              fontSize: '24px',
              cursor: 'pointer',
              padding: '4px',
              display: 'flex',
              alignItems: 'center',
              transition: 'color 0.2s'
            }}
            onMouseEnter={(e) => e.target.style.color = '#1f2937'}
            onMouseLeave={(e) => e.target.style.color = '#6b7280'}
          >
            ←
          </button>
          <div>
            <h2 style={{
              fontSize: '24px',
              fontWeight: 'bold',
              color: '#1f2937',
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <Wand2 style={{ width: '28px', height: '28px', color: '#A78BFA' }} />
              Реставратор
            </h2>
            <p style={{
              fontSize: '14px',
              color: '#6b7280',
              margin: '4px 0 0 36px'
            }}>
              Восстановление и улучшение фотографий
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div style={{
        maxWidth: '900px',
        margin: '0 auto',
        padding: '32px 20px'
      }}>
        {/* Upload Section */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '32px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.07)',
          marginBottom: '24px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '20px'
          }}>
            <ImageIcon style={{ width: '24px', height: '24px', color: '#A78BFA' }} />
            <h3 style={{
              fontSize: '20px',
              fontWeight: 'bold',
              color: '#1f2937',
              margin: 0
            }}>
              Загрузите изображение
            </h3>
          </div>

          <label style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            border: '2px dashed #d1d5db',
            borderRadius: '12px',
            padding: '40px 20px',
            cursor: loading ? 'not-allowed' : 'pointer',
            transition: 'all 0.3s',
            background: loading ? '#f9fafb' : '#fafafa',
            opacity: loading ? 0.6 : 1
          }}
          onMouseEnter={(e) => {
            if (!loading) {
              e.currentTarget.style.borderColor = '#A78BFA';
              e.currentTarget.style.background = '#faf5ff';
            }
          }}
          onMouseLeave={(e) => {
            if (!loading) {
              e.currentTarget.style.borderColor = '#d1d5db';
              e.currentTarget.style.background = '#fafafa';
            }
          }}>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFileChange}
              disabled={loading}
              style={{ display: 'none' }}
            />
            <Upload style={{
              width: '48px',
              height: '48px',
              color: '#A78BFA',
              marginBottom: '12px'
            }} />
            <span style={{
              fontSize: '16px',
              fontWeight: '600',
              color: '#1f2937',
              marginBottom: '4px'
            }}>
              Выберите изображениe
            </span>
            <span style={{
              fontSize: '14px',
              color: '#6b7280'
            }}>
              JPG, PNG
            </span>
          </label>

          {/* Preview Grid */}
          {previews.length > 0 && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
              gap: '16px',
              marginTop: '24px'
            }}>
              {previews.map((preview, index) => (
                <div key={index} style={{
                  position: 'relative',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  aspectRatio: '1'
                }}>
                  <img
                    src={preview}
                    alt={`Preview ${index + 1}`}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                  />
                  <button
                    onClick={() => removeImage(index)}
                    disabled={loading}
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      background: 'rgba(0,0,0,0.7)',
                      border: 'none',
                      borderRadius: '50%',
                      width: '28px',
                      height: '28px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: loading ? 'not-allowed' : 'pointer',
                      transition: 'all 0.2s',
                      opacity: loading ? 0.5 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (!loading) e.currentTarget.style.background = 'rgba(0,0,0,0.9)';
                    }}
                    onMouseLeave={(e) => {
                      if (!loading) e.currentTarget.style.background = 'rgba(0,0,0,0.7)';
                    }}
                  >
                    <X style={{ width: '16px', height: '16px', color: 'white' }} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Prompt Section */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '32px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.07)',
          marginBottom: '24px'
        }}>
          <label style={{
            display: 'block',
            fontSize: '16px',
            fontWeight: '600',
            color: '#1f2937',
            marginBottom: '12px'
          }}>
            Описание (что изменить/добавить)
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Например: Восстановить детали, добавить яркости, убрать царапины"
            disabled={loading}
            rows={4}
            style={{
              width: '100%',
              padding: '16px',
              fontSize: '15px',
              border: '2px solid #e5e7eb',
              borderRadius: '12px',
              resize: 'vertical',
              fontFamily: 'inherit',
              transition: 'border-color 0.2s',
              background: loading ? '#f9fafb' : 'white',
              boxSizing: 'border-box'
            }}
            onFocus={(e) => e.target.style.borderColor = '#A78BFA'}
            onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
          />
        </div>

        {/* Tips Section */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.07)',
          marginBottom: '24px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '16px'
          }}>
            <Lightbulb style={{ width: '22px', height: '22px', color: '#f59e0b' }} />
            <h4 style={{
              fontSize: '18px',
              fontWeight: 'bold',
              color: '#1f2937',
              margin: 0
            }}>
              Советы для лучшего результата
            </h4>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{
              padding: '14px 16px',
              background: '#fef3c7',
              borderLeft: '4px solid #f59e0b',
              borderRadius: '8px'
            }}>
              <p style={{
                fontSize: '14px',
                color: '#78350f',
                margin: 0,
                lineHeight: '1.6'
              }}>
                💡 <strong>Описание к фото:</strong> Опишите, что нужно исправить или улучшить. Например: "восстановить поврежденные участки", "сделать цвета ярче"
              </p>
            </div>

            

            <div style={{
              padding: '14px 16px',
              background: '#f0fdf4',
              borderLeft: '4px solid #10b981',
              borderRadius: '8px'
            }}>
              <p style={{
                fontSize: '14px',
                color: '#065f46',
                margin: 0,
                lineHeight: '1.6'
              }}>
                ⚡ <strong>Скорость:</strong> Обработка занимает 30-60 секунд. Результат появится автоматически
              </p>
            </div>

            
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div style={{
            background: '#fee',
            border: '1px solid #fcc',
            borderRadius: '12px',
            padding: '16px 20px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <AlertCircle style={{ width: '20px', height: '20px', color: '#dc2626', flexShrink: 0 }} />
            <span style={{ color: '#dc2626', fontSize: '15px' }}>{error}</span>
          </div>
        )}

        {/* Result Section */}
        {result && (
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '32px',
            boxShadow: '0 4px 6px rgba(0,0,0,0.07)',
            marginBottom: '24px'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '20px'
            }}>
              <CheckCircle style={{ width: '24px', height: '24px', color: '#10b981' }} />
              <h3 style={{
                fontSize: '20px',
                fontWeight: 'bold',
                color: '#1f2937',
                margin: 0
              }}>
                Готово!
              </h3>
            </div>
            
            {Array.isArray(result) ? (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: '20px'
              }}>
                {result.map((img, index) => (
                  <div key={index} style={{
                    background: '#f9fafb',
                    borderRadius: '12px',
                    padding: '16px',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                  }}>
                    <img
                      src={img}
                      alt={`Result ${index + 1}`}
                      style={{
                        width: '100%',
                        borderRadius: '8px',
                        marginBottom: '12px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                      }}
                    />
                    <a
                      href={img}
                      download={`flux-result-${index + 1}.${options.outputFormat}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        color: 'white',
                        padding: '10px 20px',
                        borderRadius: '8px',
                        textDecoration: 'none',
                        fontWeight: '600',
                        fontSize: '14px',
                        transition: 'all 0.3s',
                        width: '100%',
                        justifyContent: 'center'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                      onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                    >
                      <Download style={{ width: '16px', height: '16px' }} />
                      Скачать #{index + 1}
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <>
                <img
                  src={result}
                  alt="Result"
                  style={{
                    width: '100%',
                    borderRadius: '12px',
                    marginBottom: '20px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                  }}
                />
                <a
                  href={result}
                  download={`flux-result.${options.outputFormat}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    color: 'white',
                    padding: '14px 28px',
                    borderRadius: '10px',
                    textDecoration: 'none',
                    fontWeight: '600',
                    fontSize: '16px',
                    transition: 'all 0.3s',
                    boxShadow: '0 4px 12px rgba(16,185,129,0.3)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 6px 16px rgba(16,185,129,0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(16,185,129,0.3)';
                  }}
                >
                  <Download style={{ width: '20px', height: '20px' }} />
                  Скачать изображение
                </a>
              </>
            )}
          </div>
        )}

        {/* Loading Info */}
        {loading && (
          <div style={{
            background: 'linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%)',
            border: '2px solid #d8b4fe',
            borderRadius: '16px',
            padding: '24px',
            marginBottom: '24px'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '16px'
            }}>
              <Loader style={{
                width: '24px',
                height: '24px',
                color: '#A78BFA',
                animation: 'spin 1s linear infinite'
              }} />
              <h4 style={{
                fontSize: '18px',
                fontWeight: 'bold',
                color: '#6b21a8',
                margin: 0
              }}>
                Обработка изображения...
              </h4>
            </div>
            <p style={{
              fontSize: '15px',
              color: '#6b21a8',
              margin: 0,
              lineHeight: '1.6'
            }}>
              Пожалуйста, подождите. Обработка может занять до минуты.
            </p>
            <div style={{
              marginTop: '16px',
              height: '6px',
              background: '#e9d5ff',
              borderRadius: '3px',
              overflow: 'hidden'
            }}>
              <div style={{
                height: '100%',
                width: '100%',
                background: 'linear-gradient(90deg, #A78BFA, #8b5cf6, #A78BFA)',
                backgroundSize: '200% 100%',
                animation: 'progress 2s linear infinite'
              }} />
            </div>
          </div>
        )}

        {/* Submit Button */}
        <button
          onClick={handleSubmit}
          disabled={loading || files.length === 0 || !prompt.trim()}
          style={{
            width: '100%',
            padding: '18px',
            background: loading || files.length === 0 || !prompt.trim()
              ? '#d1d5db'
              : 'linear-gradient(135deg, #A78BFA 0%, #8b5cf6 100%)',
            color: 'white',
            border: 'none',
            borderRadius: '12px',
            fontSize: '18px',
            fontWeight: 'bold',
            cursor: loading || files.length === 0 || !prompt.trim() ? 'not-allowed' : 'pointer',
            transition: 'all 0.3s',
            boxShadow: loading || files.length === 0 || !prompt.trim()
              ? 'none'
              : '0 4px 12px rgba(167,139,250,0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px'
          }}
          onMouseEnter={(e) => {
            if (!loading && files.length > 0 && prompt.trim()) {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 6px 16px rgba(167,139,250,0.4)';
            }
          }}
          onMouseLeave={(e) => {
            if (!loading && files.length > 0 && prompt.trim()) {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(167,139,250,0.3)';
            }
          }}
        >
          {loading ? (
            <>
              <Loader style={{ width: '20px', height: '20px', animation: 'spin 1s linear infinite' }} />
              Обработка...
            </>
          ) : (
            <>
              🚀 Обработать изображение
            </>
          )}
        </button>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes progress {
          0% { background-position: 0% 0%; }
          100% { background-position: 200% 0%; }
        }
      `}</style>
    </div>
  );
};

export default FluxKontext;