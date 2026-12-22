import React, { useEffect, useRef, useState } from 'react';
import { Eraser, RotateCcw, CheckCircle2, AlertCircle } from 'lucide-react';

export default function SignaturePad({
  onConfirm,
  disabled = false,
  darkMode = false,
  initialSignature = null,
  lang = 'fr',
  t = {},
}) {
  const copy = {
    fr: {
      title: 'Signature de confirmation de réception',
      hint: 'Signez à l’aide de la souris ou de l’écran tactile.',
      clear: 'Effacer',
      restart: 'Recommencer',
      placeholder: 'Zone de signature manuscrite',
      needSignature: 'Veuillez apposer votre signature avant de confirmer.',
      legal: 'Cette signature tracée dans le navigateur est enregistrée comme preuve de confirmation de réception et ne constitue pas une signature électronique qualifiée.',
      confirm: 'Confirmer la signature',
    },
    ar: {
      title: 'توقيع تأكيد الاستلام',
      hint: 'وقّع باستخدام الفأرة أو شاشة اللمس.',
      clear: 'مسح',
      restart: 'البدء من جديد',
      placeholder: 'منطقة التوقيع اليدوي',
      needSignature: 'يرجى وضع توقيعك قبل التأكيد.',
      legal: 'يُستخدم هذا التوقيع المرسوم في المتصفح كإثبات لاستلام الوثائق ولا يُعد توقيعاً إلكترونياً مؤهلاً.',
      confirm: 'تأكيد التوقيع',
    },
    en: {
      title: 'Receipt confirmation signature',
      hint: 'Sign with a mouse or touchscreen.',
      clear: 'Clear',
      restart: 'Restart',
      placeholder: 'Handwritten signature area',
      needSignature: 'Please add your signature before confirming.',
      legal: 'This browser-drawn signature is recorded as receipt confirmation evidence and is not a qualified electronic signature.',
      confirm: 'Confirm signature',
    },
  };
  const strings = copy[lang] || copy.fr;
  const canvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef({ x: 0, y: 0 });

  const [hasStroke, setHasStroke] = useState(Boolean(initialSignature));
  const [errorMessage, setErrorMessage] = useState('');

  const setupCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const width = Math.max(rect.width, 280);
    const height = Math.max(rect.height, 190);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = darkMode ? '#f8fafc' : '#0f172a';

    if (initialSignature) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, width, height);
      };
      img.src = initialSignature;
    }
  };

  useEffect(() => {
    setupCanvas();
    const handleResize = () => {
      if (!hasStroke) {
        setupCanvas();
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [darkMode]);

  const getCoordinates = (event) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  };

  const handlePointerDown = (event) => {
    if (disabled) return;
    event.preventDefault();

    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.setPointerCapture(event.pointerId);
    const point = getCoordinates(event);
    lastPointRef.current = point;
    isDrawingRef.current = true;
    setErrorMessage('');

    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    ctx.lineTo(point.x + 0.1, point.y + 0.1);
    ctx.stroke();
    setHasStroke(true);
  };

  const handlePointerMove = (event) => {
    if (!isDrawingRef.current || disabled) return;
    event.preventDefault();

    const canvas = canvasRef.current;
    if (!canvas) return;

    const point = getCoordinates(event);
    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();

    lastPointRef.current = point;
  };

  const stopDrawing = (event) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas && event?.pointerId !== undefined) {
      try {
        canvas.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore if pointer capture is already released
      }
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
    setErrorMessage('');
  };

  const handleConfirm = () => {
    if (disabled) return;
    if (!hasStroke) {
      setErrorMessage(strings.needSignature);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const signatureDataUrl = canvas.toDataURL('image/png');
    if (typeof onConfirm === 'function') {
      onConfirm(signatureDataUrl);
    }
  };

  return (
    <div className={`signature-pad-box ${darkMode ? 'dark' : ''}`}>
      <div className="signature-pad-header">
        <div>
          <h4>{strings.title}</h4>
          <p>{strings.hint}</p>
        </div>
        <div className="signature-pad-actions">
          <button
            type="button"
            className="btn-secondary-sm"
            onClick={handleClear}
            disabled={disabled || !hasStroke}
            title="Effacer la signature"
          >
            <Eraser size={16} />
            <span>{strings.clear}</span>
          </button>
          <button
            type="button"
            className="btn-secondary-sm"
            onClick={handleClear}
            disabled={disabled || !hasStroke}
            title="Recommencer la signature"
          >
            <RotateCcw size={16} />
            <span>{strings.restart}</span>
          </button>
        </div>
      </div>

      <div className="signature-canvas-wrapper">
        <canvas
          ref={canvasRef}
          className="signature-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={stopDrawing}
          onPointerCancel={stopDrawing}
          style={{ touchAction: 'none' }}
        />
        {!hasStroke && (
          <div className="signature-placeholder" aria-hidden="true">
            {strings.placeholder}
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="signature-error" role="alert">
          <AlertCircle size={16} />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="signature-legal-note">
        <AlertCircle size={15} />
        <span>
          {strings.legal}
        </span>
      </div>

      <div className="signature-confirm-bar">
        <button
          type="button"
          className="btn-primary-action"
          onClick={handleConfirm}
          disabled={disabled || !hasStroke}
        >
          <CheckCircle2 size={18} />
          <span>{strings.confirm}</span>
        </button>
      </div>
    </div>
  );
}