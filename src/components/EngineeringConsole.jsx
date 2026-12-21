import React, { useCallback, useEffect, useRef } from 'react';
import { Coffee, Moon, Sun, Terminal, X } from 'lucide-react';
import { MODAL_QUICK_COMMANDS, useEngineeringConsole } from '../hooks/useEngineeringConsole';
import ConsoleOutput from './ConsoleOutput';

export default function EngineeringConsole({
  open,
  initialCommand,
  onClearInitialCommand,
  onClose,
  data,
  isDarkMode,
  onToggleTheme,
  coffeeCount,
  onBrewCoffee,
  onCopyEmail,
  onHealthUpdate,
}) {
  const inputRef = useRef(null);
  const outputRef = useRef(null);

  const { command, setCommand, entries, busy, execute, handleKeyDown } = useEngineeringConsole({
    data,
    isDarkMode,
    onToggleTheme,
    coffeeCount,
    onBrewCoffee,
    onCopyEmail,
    onHealthUpdate,
    inputRef,
  });

  const jumpTo = useCallback(
    (id) => {
      onClose();
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        });
      }, 40);
    },
    [onClose]
  );

  useEffect(() => {
    if (!open) return undefined;
    const prevFocus = document.activeElement;
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', onKeyDown);
      if (prevFocus && typeof prevFocus.focus === 'function') {
        prevFocus.focus();
      }
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open && initialCommand) {
      execute(initialCommand);
      onClearInitialCommand?.();
    }
  }, [open, initialCommand, execute, onClearInitialCommand]);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [entries, open]);

  if (!open) return null;

  return (
    <div
      className="console-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="engineering-console"
        role="dialog"
        aria-modal="true"
        aria-labelledby="engineering-console-title"
      >
        <div className="console-header">
          <div className="console-title-group">
            <Terminal size={15} aria-hidden="true" />
            <h2 id="engineering-console-title" className="mono-meta">
              thimira@edge — ~/portfolio
            </h2>
          </div>
          <div className="console-header-actions">
            <button
              type="button"
              className="console-mini-btn"
              onClick={() => execute('theme')}
              aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title="Toggle theme"
            >
              {isDarkMode ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="console-mini-btn"
              onClick={() => execute('coffee')}
              aria-label="Brew coffee on desk"
              title="Brew coffee"
            >
              <Coffee size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="console-close-btn"
              onClick={onClose}
              aria-label="Close engineering console"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="console-quick-bar" role="group" aria-label="Quick commands">
          {MODAL_QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              className="console-chip mono-meta"
              disabled={busy}
              onClick={() => execute(cmd)}
            >
              {cmd}
            </button>
          ))}
        </div>

        <div ref={outputRef} className="console-output" role="log" aria-live="polite">
          <ConsoleOutput entries={entries} onJump={jumpTo} />
        </div>

        <form
          className="console-input-row"
          onSubmit={(event) => {
            event.preventDefault();
            execute(command);
          }}
        >
          <span className="console-prompt mono-meta" aria-hidden="true">
            thimira@edge:~$
          </span>
          <input
            ref={inputRef}
            type="text"
            className="console-input mono-meta"
            value={command}
            onChange={(event) => setCommand(event.target.value)}
            onKeyDown={handleKeyDown}
            disabled={busy}
            placeholder="Type help, activity, ask <question>..."
            aria-label="Engineering console command"
            autoComplete="off"
            spellCheck="false"
          />
          <kbd className="console-esc mono-meta" aria-hidden="true">ESC</kbd>
        </form>
      </div>
    </div>
  );
}
