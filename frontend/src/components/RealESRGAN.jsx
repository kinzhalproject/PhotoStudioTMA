import React, { useState } from 'react';
import apiService from '../services/api.service';

const RealESRGAN = ({ onBack, tg }) => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [options, setOptions] = useState({
    scale: 2,
    face: false,
    model: 'RealESRGAN_x4plus'
  });

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setResult(null);
      setError(null);
    }
  };

  const handleSubmit = async () => {
    if (!file) {
      setError('Пожалуйста, выберите изображение');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      tg?.MainButton.showProgress();
      const response = await apiService.realESRGAN(file, options);
      
      if (response.success) {
        setResult(response.output);
        tg?.showAlert('✅ Изображение успешно обработано!');
      } else {
        setError('Ошибка обработки изображения');
      }
    } catch (err) {
      setError(err.message || 'Произошла ошибка при обработке');
      tg?.showAlert('❌ ' + (err.message || 'Ошибка обработки'));
    } finally {
      setLoading(false);
      tg?.MainButton.hideProgress();
    }
  };

  return (
    <div className="model-view">
      <div className="header">
        <button className="back-button" onClick={onBack}>
          ← Назад
        </button>
        <h2>✨ Real ESRGAN</h2>
      </div>

      <div className="content">
        <div className="upload-section">
          <label className="file-input-label">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={loading}
            />
            <span>📁 Выбрать изображение</span>
          </label>

          {preview && (
            <div className="preview">
              <img src={preview} alt="Preview" />
            </div>
          )}
        </div>

        <div className="options-section">
          <h3>Настройки</h3>
          
          <div className="option">
            <label>Масштаб: {options.scale}x</label>
            <input
              type="range"
              min="2"
              max="4"
              value={options.scale}
              onChange={(e) => setOptions({...options, scale: parseInt(e.target.value)})}
              disabled={loading}
            />
          </div>

          <div className="option">
            <label>
              <input
                type="checkbox"
                checked={options.face}
                onChange={(e) => setOptions({...options, face: e.target.checked})}
                disabled={loading}
              />
              Улучшение лиц
            </label>
          </div>

          <div className="option">
            <label>Модель:</label>
            <select
              value={options.model}
              onChange={(e) => setOptions({...options, model: e.target.value})}
              disabled={loading}
            >
              <option value="RealESRGAN_x4plus">RealESRGAN x4 Plus</option>
              <option value="RealESRNet_x4plus">RealESRNet x4 Plus</option>
              <option value="RealESRGAN_x4plus_anime_6B">Anime 6B</option>
            </select>
          </div>
        </div>

        {error && <div className="error-message">❌ {error}</div>}

        {result && (
          <div className="result-section">
            <h3>Результат:</h3>
            <img src={result} alt="Result" className="result-image" />
            <a href={result} download="enhanced-image.jpg" className="download-button">
              📥 Скачать
            </a>
          </div>
        )}

        <button
          className="submit-button"
          onClick={handleSubmit}
          disabled={loading || !file}
        >
          {loading ? '⏳ Обработка...' : '🚀 Улучшить изображение'}
        </button>
      </div>
    </div>
  );
};

export default RealESRGAN;
