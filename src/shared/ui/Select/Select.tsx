import {
  CSSProperties,
  KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';

import { SelectOption } from 'shared/model/types/select';
import { Icon } from 'shared/ui/Icon';

import styles from './Select.module.css';

const VIEWPORT_MARGIN = 8;
const MENU_GAP = 6;
const MENU_MAX_HEIGHT = 320;

type MenuPosition = {
  left: number;
  maxHeight: number;
  placement: 'bottom' | 'top';
  top: number;
  width: number;
};

export type SelectProps<T> = {
  ariaLabel?: string;
  className?: string;
  disabled?: boolean;
  label?: string;
  onChange?: (value?: T) => void;
  options: SelectOption<T>[];
  placeholder?: string;
  size?: 'compact' | 'default';
  value?: string;
};

const joinClassNames = (...values: Array<string | false | undefined>) => (
  values.filter(Boolean).join(' ')
);

const getNextEnabledIndex = <T,>(
  options: SelectOption<T>[],
  startIndex: number,
  direction: 1 | -1,
) => {
  if (options.length === 0) {
    return -1;
  }

  for (let offset = 1; offset <= options.length; offset += 1) {
    const index = (startIndex + (offset * direction) + options.length) % options.length;
    if (!options[index].disabled) {
      return index;
    }
  }

  return -1;
};

export const Select = <T,>({
  ariaLabel,
  className,
  disabled = false,
  label,
  onChange,
  options,
  placeholder = 'Выберите значение',
  size = 'default',
  value,
}: SelectProps<T>) => {
  const [innerValue, setInnerValue] = useState(value ?? '');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [menuPosition, setMenuPosition] = useState<MenuPosition>();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const listboxId = useId();
  const selectedIndex = options.findIndex((option) => option.id === innerValue);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;
  const isDisabled = disabled || options.length === 0;

  useEffect(() => {
    setInnerValue(value ?? '');
  }, [value]);

  const updateMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    const menu = menuRef.current;

    if (!trigger || !menu) {
      return;
    }

    const triggerRect = trigger.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = document.documentElement.clientHeight;
    const availableBelow = viewportHeight - triggerRect.bottom - MENU_GAP - VIEWPORT_MARGIN;
    const availableAbove = triggerRect.top - MENU_GAP - VIEWPORT_MARGIN;
    const desiredHeight = Math.min(menu.scrollHeight, MENU_MAX_HEIGHT);
    const placement = availableBelow >= desiredHeight || availableBelow >= availableAbove
      ? 'bottom'
      : 'top';
    const availableHeight = Math.max(
      0,
      placement === 'bottom' ? availableBelow : availableAbove,
    );
    const maxHeight = Math.min(MENU_MAX_HEIGHT, availableHeight);
    const width = Math.min(
      Math.max(triggerRect.width, menu.scrollWidth),
      viewportWidth - (VIEWPORT_MARGIN * 2),
    );
    const left = Math.min(
      Math.max(triggerRect.left, VIEWPORT_MARGIN),
      viewportWidth - VIEWPORT_MARGIN - width,
    );
    const renderedHeight = Math.min(menu.scrollHeight, maxHeight);
    const top = placement === 'bottom'
      ? triggerRect.bottom + MENU_GAP
      : triggerRect.top - MENU_GAP - renderedHeight;

    setMenuPosition({ left, maxHeight, placement, top, width });
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    updateMenuPosition();
    const resizeObserver = new ResizeObserver(updateMenuPosition);
    const trigger = triggerRef.current;

    if (trigger) {
      resizeObserver.observe(trigger);
    }

    window.addEventListener('resize', updateMenuPosition);
    window.addEventListener('scroll', updateMenuPosition, true);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateMenuPosition);
      window.removeEventListener('scroll', updateMenuPosition, true);
    };
  }, [isOpen, options, updateMenuPosition]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    setActiveIndex(
      selectedIndex >= 0 && !options[selectedIndex].disabled
        ? selectedIndex
        : getNextEnabledIndex(options, -1, 1),
    );

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) {
        return;
      }

      if (!triggerRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen, options, selectedIndex]);

  useEffect(() => {
    if (isOpen && activeIndex >= 0) {
      document
        .getElementById(`${listboxId}-option-${activeIndex}`)
        ?.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, isOpen, listboxId]);

  const selectOption = (index: number) => {
    const option = options[index];
    if (!option || option.disabled) {
      return;
    }

    setInnerValue(option.id);
    setIsOpen(false);
    onChange?.(option.option);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      setIsOpen(false);
      return;
    }

    if (event.key === 'Tab') {
      setIsOpen(false);
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      if (!isOpen) {
        setIsOpen(true);
        return;
      }

      setActiveIndex((current) => getNextEnabledIndex(options, current, direction));
      return;
    }

    if (event.key === 'Home' && isOpen) {
      event.preventDefault();
      setActiveIndex(getNextEnabledIndex(options, -1, 1));
      return;
    }

    if (event.key === 'End' && isOpen) {
      event.preventDefault();
      setActiveIndex(getNextEnabledIndex(options, 0, -1));
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (isOpen && activeIndex >= 0) {
        selectOption(activeIndex);
      } else {
        setIsOpen(true);
      }
    }
  };

  const menuStyle: CSSProperties = menuPosition
    ? {
        left: menuPosition.left,
        maxHeight: menuPosition.maxHeight,
        top: menuPosition.top,
        width: menuPosition.width,
      }
    : {
        left: VIEWPORT_MARGIN,
        maxHeight: MENU_MAX_HEIGHT,
        top: VIEWPORT_MARGIN,
        visibility: 'hidden',
      };

  return (
    <div
      className={joinClassNames(
        styles.control,
        size === 'compact' && styles.compact,
        className,
      )}
    >
      <button
        aria-activedescendant={isOpen && activeIndex >= 0
          ? `${listboxId}-option-${activeIndex}`
          : undefined}
        aria-controls={isOpen ? listboxId : undefined}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={ariaLabel ?? label}
        className={styles.trigger}
        disabled={isDisabled}
        onClick={() => setIsOpen((current) => !current)}
        onKeyDown={handleKeyDown}
        ref={triggerRef}
        role="combobox"
        type="button"
      >
        {label && <span className={styles.label}>{label}</span>}
        <span className={styles.value}>{selectedOption?.name ?? placeholder}</span>
        <Icon
          className={joinClassNames(styles.chevron, isOpen && styles.chevronOpen)}
          name="chevronDown"
          size={16}
        />
      </button>
      {isOpen && createPortal(
        <ul
          aria-label={ariaLabel ?? label}
          className={styles.menu}
          data-placement={menuPosition?.placement}
          id={listboxId}
          ref={menuRef}
          role="listbox"
          style={menuStyle}
        >
          {options.map((option, index) => {
            const isSelected = option.id === innerValue;
            const isActive = index === activeIndex;

            return (
              <li key={option.id} role="presentation">
                <button
                  aria-selected={isSelected}
                  className={joinClassNames(
                    styles.option,
                    isActive && styles.optionActive,
                    isSelected && styles.optionSelected,
                  )}
                  disabled={option.disabled}
                  id={`${listboxId}-option-${index}`}
                  onClick={() => selectOption(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => {
                    if (!option.disabled) {
                      setActiveIndex(index);
                    }
                  }}
                  role="option"
                  tabIndex={-1}
                  type="button"
                >
                  <span aria-hidden="true" className={styles.checkmark}>
                    {isSelected ? '✓' : ''}
                  </span>
                  <span>{option.name}</span>
                </button>
              </li>
            );
          })}
        </ul>,
        document.body,
      )}
    </div>
  );
};

Select.displayName = 'Select';
