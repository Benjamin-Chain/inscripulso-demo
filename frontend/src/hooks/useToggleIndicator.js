import { useState, useEffect, useRef, useCallback } from 'react';

export const useToggleIndicator = (activeState) => {
  const [indicatorStyle, setIndicatorStyle] = useState({});
  const btnLeftRef = useRef(null);
  const btnRightRef = useRef(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const updateIndicator = useCallback(() => {
    if (btnLeftRef.current && btnRightRef.current) {
      const activeBtn = activeState ? btnLeftRef.current : btnRightRef.current;
      
      const newStyle = {
        width: activeBtn.offsetWidth,
        left: activeBtn.offsetLeft,
      };
      
      setIndicatorStyle(prevStyle => {
        if (prevStyle.width !== newStyle.width || prevStyle.left !== newStyle.left) {
          return newStyle;
        }
        
        return prevStyle;
      });
    }
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      requestAnimationFrame(() => {
        updateIndicator();
      });
    }, 10);
    
    return () => clearTimeout(timer);
  }, [activeState, updateIndicator]);

  useEffect(() => {
    const timer = setTimeout(() => {
      updateIndicator();
    }, 50);
    
    const handleResize = () => {
      requestAnimationFrame(() => {
        updateIndicator();
      });
    };
    
    window.addEventListener('resize', handleResize);
    
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
    };
  }, [updateIndicator]);

  return {
    indicatorStyle,
    btnLeftRef,
    btnRightRef
  };
}; 