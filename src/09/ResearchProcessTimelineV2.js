import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import html2canvas from 'html2canvas';
import './ResearchProcessTimelineV2.css';
import content from '../01/content.json';

const STORAGE_KEY = 'research-process-timeline-v2-v1';
const DATASET_KEY = 'research-process-timeline-v2-dataset-v1';

const datasets = Array.isArray(content) ? content : [content];

const METHODS = [
  'Text Archive',
  'Image Archive',
  'Text Analysis',
  'Formal Analysis',
  'Contextual Analysis',
  'Expert Interview',
  'User Survey',
  'Observation',
  'Journey Mapping',
  'Stakeholder Card Sorting',
  'Spatial Mapping',
  'Name Your Own Method'
];

let cardIdCounter = 0;
const createCardId = () => {
  cardIdCounter += 1;
  return `card-${Date.now().toString(36)}-${cardIdCounter}`;
};

const fitTextarea = (element) => {
  if (!element) return;
  element.style.height = 'auto';
  element.style.height = `${element.scrollHeight}px`;
};

const loadDatasetIndex = () => {
  const saved = Number(localStorage.getItem(DATASET_KEY));
  return Number.isInteger(saved) && datasets[saved] ? saved : 0;
};

const readCards = (value) => {
  if (!Array.isArray(value)) return [];
  return value
    .filter((entry) => entry && typeof entry === 'object')
    .map((entry) => ({
      id: typeof entry.id === 'string' ? entry.id : createCardId(),
      method: typeof entry.method === 'string' ? entry.method : '',
      notes: typeof entry.notes === 'string' ? entry.notes : '',
      position: (
        typeof entry.position === 'object' &&
        entry.position !== null &&
        Number.isFinite(entry.position.x) &&
        Number.isFinite(entry.position.y)
      ) ? { x: entry.position.x, y: entry.position.y } : null,
    }));
};

const blankAnswers = () => ({
  names: '',
  cards: [],
});

const loadAnswers = () => {
  const blank = blankAnswers();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== 'object') return blank;
    return {
      names: typeof saved.names === 'string' ? saved.names : '',
      cards: readCards(saved.cards),
    };
  } catch {
    return blank;
  }
};

const getSpectrumColor = (position) => {
  const y = Number.isFinite(position?.y) ? position.y : 0.5;
  const hue = 199 + (59 - 199) * Math.max(0, Math.min(1, y));
  return `hsl(${hue} 100% 50%)`;
};

function ResearchProcessTimelineV2() {
  const [answers, setAnswers] = useState(loadAnswers);
  const [selectedDataset, setSelectedDataset] = useState(loadDatasetIndex);
  const [confirmReset, setConfirmReset] = useState(false);
  const [dragging, setDragging] = useState(null);
  const [screenshotUrl, setScreenshotUrl] = useState(null);
  const mapRef = useRef(null);
  const dragRef = useRef(null);
  const confirmRef = useRef(null);
  const timelineSectionRef = useRef(null);

  useEffect(() => {
    document.title = 'Practice 09: Research Process Timeline V2';
  }, []);

  useEffect(() => {
    document.body.classList.add('practice-09');
    const printRules = document.createElement('style');
    printRules.textContent = '@page { margin: 1.4cm; } @media print { html { height: auto; overflow: visible; } }';
    document.head.appendChild(printRules);
    return () => {
      document.body.classList.remove('practice-09');
      printRules.remove();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
    } catch {
      // The exercise still works when browser storage is unavailable.
    }
  }, [answers]);

  useEffect(() => {
    try {
      localStorage.setItem(DATASET_KEY, selectedDataset);
    } catch {
      // ignore
    }
  }, [selectedDataset]);

  useEffect(() => {
    if (!confirmReset) return undefined;
    const previouslyFocused = document.activeElement;
    confirmRef.current?.querySelector('button')?.focus();
    const onKey = (event) => {
      if (event.key === 'Escape') setConfirmReset(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [confirmReset]);

  const addCard = (method) => {
    const card = { id: createCardId(), method, notes: '', position: { x: 0.05, y: 0.08 } };
    setAnswers((current) => ({ ...current, cards: [...current.cards, card] }));
  };

  const updateNotes = (id, notes) => {
    setAnswers((current) => ({
      ...current,
      cards: current.cards.map((card) => (card.id === id ? { ...card, notes } : card)),
    }));
  };

  const removeCard = (id) => {
    setAnswers((current) => ({
      ...current,
      cards: current.cards.filter((card) => card.id !== id),
    }));
  };

  const placeCard = (id, position) => {
    setAnswers((current) => ({
      ...current,
      cards: current.cards.map((card) => (card.id === id ? { ...card, position } : card)),
    }));
  };

  // Drag handlers
  const startDrag = (event, card) => {
    if (event.button !== 0) return;
    if (event.target.closest('textarea, .timeline-v2-card-remove')) return;
    const surface = event.currentTarget;
    const rect = surface.getBoundingClientRect();
    try { surface.setPointerCapture(event.pointerId); } catch { /* ignore */ }
    const state = {
      id: card.id,
      pointerId: event.pointerId,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      width: rect.width,
      height: rect.height,
      clientX: event.clientX,
      clientY: event.clientY,
      moved: false,
    };
    dragRef.current = state;
    setDragging(state);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  };

  const onPointerMove = (event) => {
    const current = dragRef.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const moved = current.moved || Math.hypot(event.clientX - current.clientX, event.clientY - current.clientY) > 3;
    const next = { ...current, clientX: event.clientX, clientY: event.clientY, moved };
    dragRef.current = next;
    setDragging(next);
  };

  const onPointerUp = (event) => {
    const current = dragRef.current;
    if (!current || current.pointerId !== event.pointerId) return;
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    if (current.moved) {
      const map = mapRef.current?.getBoundingClientRect();
      if (map) {
        const x = Math.max(0, Math.min(1, (event.clientX - current.offsetX + current.width / 2 - map.left) / map.width));
        const y = Math.max(0, Math.min(1, (event.clientY - current.offsetY + current.height / 2 - map.top) / map.height));
        const inMap = (
          event.clientX >= map.left - 40 && event.clientX <= map.right + 40 &&
          event.clientY >= map.top - 40 && event.clientY <= map.bottom + 40
        );
        if (inMap) placeCard(current.id, { x, y });
      }
    }
    dragRef.current = null;
    setDragging(null);
  };

  const exportPdf = async () => {
    if (mapRef.current) {
      try {
        const canvas = await html2canvas(mapRef.current, { useCORS: true, scale: 2 });
        setScreenshotUrl(canvas.toDataURL('image/png'));
      } catch {
        setScreenshotUrl(null);
      }
    }
    setTimeout(()=> window.print(), 500)
    
  };

  const resetWork = () => {
    setAnswers(blankAnswers());
    setSelectedDataset(0);
    setConfirmReset(false);
    setDragging(null);
    dragRef.current = null;
    window.scrollTo(0, 0);
  };

  const loose = answers.cards.filter((card) => card.position === null);
  const placed = answers.cards
    .filter((card) => card.position !== null)
    .sort((a, b) => a.position.x - b.position.x);

  const renderCard = (card) => {
    const isDragging = dragging?.id === card.id && dragging.moved;
    const isPlaced = card.position !== null;
    return (
      <article
        key={card.id}
        className={[
          'timeline-v2-card',
          isPlaced && !isDragging ? 'is-placed' : '',
          isDragging ? 'is-dragging' : '',
        ].filter(Boolean).join(' ')}
        style={isDragging ? {
          position: 'fixed',
          left: dragging.clientX - dragging.offsetX,
          top: dragging.clientY - dragging.offsetY,
          width: dragging.width,
          zIndex: 50,
          backgroundColor: getSpectrumColor({ y: (dragging.clientY - (mapRef.current?.getBoundingClientRect().top ?? 0)) / (mapRef.current?.getBoundingClientRect().height ?? 1) }),
        } : isPlaced ? {
          left: `${card.position.x * 100}%`,
          top: `${card.position.y * 100}%`,
          backgroundColor: getSpectrumColor(card.position),
        } : undefined}
        onPointerDown={(event) => startDrag(event, card)}
      >
        <header className="timeline-v2-card-header">
          <strong className="timeline-v2-card-title">{card.method}</strong>
          <button
            className="timeline-v2-card-remove"
            type="button"
            aria-label={`Remove ${card.method} card`}
            onClick={() => removeCard(card.id)}
          >
            &times;
          </button>
        </header>
        <textarea
          className="timeline-v2-card-notes"
          value={card.notes}
          placeholder="Describe the specific approaches, insights and output you hope to collect from this method. At least 2-3 sentences."
          aria-label={`Notes for ${card.method}`}
          rows={3}
          ref={fitTextarea}
          onChange={(event) => {
            fitTextarea(event.currentTarget);
            updateNotes(card.id, event.target.value);
          }}
          onPointerDown={(event) => event.stopPropagation()}
        />
        {card.notes.trim() && (
          <p className="timeline-v2-card-notes-print">{card.notes.trim()}</p>
        )}
      </article>
    );
  };

  return (
    <main className="timeline-v2-shell">
      <header className="timeline-v2-topbar">
        <div className="topbar-left">
          <Link to="/" className="timeline-v2-home-link">Practices</Link>
          <h1>Research Process Timeline V2</h1>
        </div>
        {selectedDataset !== null && datasets[selectedDataset] && (
          <p className="timeline-v2-topbar-project">
            {datasets[selectedDataset].projectDescription}
          </p>
        )}
        <div className="timeline-v2-actions">
          <button className="reset-button" type="button" onClick={() => setConfirmReset(true)}>
            Reset
          </button>
          <button className="export-pdf" type="button" onClick={exportPdf}>
            Export PDF
          </button>
        </div>
      </header>

      <section className="timeline-v2-step is-names" aria-label="Step 01: Student names">
        <div className="timeline-v2-step-head">
          <p className="timeline-v2-step-label">
            <span className="timeline-v2-step-number">01</span>
            list out your names
          </p>
        </div>
        <div className="timeline-v2-step-body">
          
          <textarea
            className="timeline-v2-names"
            ref={fitTextarea}
            value={answers.names}
            placeholder="One name per line"
            aria-labelledby="names-prompt"
            rows={3}
            onChange={(event) => {
              fitTextarea(event.currentTarget);
              const { value } = event.target;
              setAnswers((current) => ({ ...current, names: value }));
            }}
          />
          <p className="timeline-v2-names-print">
            {answers.names
              .split(/\r?\n/)
              .map((name) => name.trim())
              .filter(Boolean)
              .join(', ')}
          </p>
        </div>
      </section>

      <section className="timeline-v2-step is-dataset" aria-label="Step 02: Project">
        <div className="timeline-v2-step-head">
          <p className="timeline-v2-step-label">
            <span className="timeline-v2-step-number">02</span>
            Select your project
          </p>
        </div>
        <div className="timeline-v2-step-body">
          <div className="timeline-v2-step-copy">
            Remember these?
          </div>
          <label className="timeline-v2-data-picker">
            
            <select
              value={selectedDataset}
              onChange={(event) => {
                setSelectedDataset(Number(event.target.value));
                setTimeout(() => {
                  timelineSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 0);
              }}
            >
              {datasets.map((dataset, index) => (
                <option value={index} key={`${index}-${dataset.projectDescription}`}>
                  {dataset.projectDescription}
                </option>
              ))}
            </select>
          </label>
          <p className="timeline-v2-dataset-print">
            {datasets[selectedDataset]?.projectDescription}
          </p>
        </div>
      </section>

      <section className="timeline-v2-step is-timeline" aria-label="Step 03: Research Process Timeline" ref={timelineSectionRef}>
        <div className="timeline-v2-step-head">
          <p className="timeline-v2-step-label">
            <span className="timeline-v2-step-number">03</span>
            Research Process Timeline
          </p>
        </div>
        <div className="timeline-v2-step-body is-full">
          Select and describe AT LEAST four research prompts that you learned in this course and place them in the appropriate position on the timeline. 
          <p className="timeline-v2-names-print" aria-hidden="true">
            {answers.names.split(/\r?\n/).map((n) => n.trim()).filter(Boolean).join(', ')}
          </p>
          <p className="timeline-v2-project-print" aria-hidden="true">
            {datasets[selectedDataset]?.projectDescription}
          </p>
          <div className="timeline-v2-method-buttons" role="group" aria-label="Research methods">
            {METHODS.map((method) => {
              const active = answers.cards.some((card) => card.method === method);
              return (
                <button
                  key={method}
                  type="button"
                  className="timeline-v2-method-btn"
                  disabled={active}
                  onClick={() => addCard(method)}
                >
                  {method}
                </button>
              );
            })}
          </div>

          {loose.length > 0 && (
            <ul className="timeline-v2-card-dock" aria-label="Cards not yet placed on timeline">
              {loose.map((card) => (
                <li key={card.id}>{renderCard(card)}</li>
              ))}
            </ul>
          )}

          <div className="timeline-v2-map" ref={mapRef} aria-label="Theory–practice map">
            <div className="timeline-v2-map-line" />
            <div className="timeline-v2-map-arrow" />
            <div className="timeline-v2-map-axis" aria-hidden="true">
              <span className="timeline-v2-axis-label is-theory">Theory</span>
              <span className="timeline-v2-axis-label is-practice">Practice</span>
            </div>
            {placed.map((card) => renderCard(card))}
          </div>
          {screenshotUrl && (
            <img
              className="timeline-v2-screenshot"
              src={screenshotUrl}
              alt="Timeline screenshot"
              aria-hidden="true"
            />
          )}
          <div className="timeline-v2-below-map">
            <p>
            Set your paper size to 11 x 17 (tabloid) landscape.
          </p>
            <button className="export-pdf" type="button" onClick={exportPdf}>
              Export PDF
            </button>
          </div>
        </div>
      </section>

      {confirmReset && (
        <div
          className="timeline-v2-confirm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-confirm-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setConfirmReset(false);
          }}
        >
          <div className="timeline-v2-confirm-panel" ref={confirmRef}>
            <p id="reset-confirm-title">Are you sure? This will delete all your progress thus far.</p>
            <div className="timeline-v2-confirm-actions">
              <button type="button" onClick={() => setConfirmReset(false)}>Cancel</button>
              <button type="button" onClick={resetWork}>Reset</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default ResearchProcessTimelineV2;
