import React, { useState, useRef, useEffect } from 'react';
import styles from './Tooltip.module.css';

const Tooltip = ({ children, content, position = 'bottom' }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [tooltipStyle, setTooltipStyle] = useState({});
  const triggerRef = useRef(null);

  useEffect(() => {
    if (isVisible && triggerRef.current) {
      const triggerRect = triggerRef.current.getBoundingClientRect();
      
      // Find the help icon (?) within the trigger
      const helpIcon = triggerRef.current.querySelector('.tooltip-help-icon');
      const iconRect = helpIcon ? helpIcon.getBoundingClientRect() : triggerRect;
      
      const style = {};

      switch (position) {
        case 'bottom':
          style.top = `${iconRect.bottom + 12}px`;
          style.left = `${iconRect.left + iconRect.width / 2}px`;
          style.transform = 'translateX(-50%)';
          break;
        case 'top':
          style.bottom = `${window.innerHeight - iconRect.top + 12}px`;
          style.left = `${iconRect.left + iconRect.width / 2}px`;
          style.transform = 'translateX(-50%)';
          break;
        case 'left':
          style.top = `${iconRect.top + iconRect.height / 2}px`;
          style.right = `${window.innerWidth - iconRect.left + 12}px`;
          style.transform = 'translateY(-50%)';
          break;
        case 'right':
          style.top = `${iconRect.top + iconRect.height / 2}px`;
          style.left = `${iconRect.right + 12}px`;
          style.transform = 'translateY(-50%)';
          break;
        default:
          break;
      }

      setTooltipStyle(style);
    }
  }, [isVisible, position]);

  return (
    <div className={styles.tooltipContainer}>
      <span
        ref={triggerRef}
        className={styles.tooltipTrigger}
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
        onClick={() => setIsVisible(!isVisible)}
      >
        {children}
      </span>
      {isVisible && (
        <div 
          className={`${styles.tooltipContent} ${styles[position]}`}
          style={tooltipStyle}
        >
          {content}
        </div>
      )}
    </div>
  );
};

export default Tooltip;

