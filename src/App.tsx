import React, { useState, useEffect, useRef } from 'react';
import { evaluate, format } from 'mathjs';
import { Delete } from 'lucide-react';

type AngleMode = 'DEG' | 'RAD';

export default function App() {
  const [expression, setExpression] = useState('');
  const [result, setResult] = useState('');
  const [angleMode, setAngleMode] = useState<AngleMode>('DEG');
  const [memory, setMemory] = useState<number>(0);
  const [hasError, setHasError] = useState(false);
  const [isEvaluated, setIsEvaluated] = useState(false);
  const displayRef = useRef<HTMLDivElement>(null);

  // Auto-scroll display to right
  useEffect(() => {
    if (displayRef.current) {
      displayRef.current.scrollLeft = displayRef.current.scrollWidth;
    }
  }, [expression, result]);

  const handleInput = (value: string) => {
    if (hasError) {
      setExpression(value);
      setResult('');
      setHasError(false);
      setIsEvaluated(false);
      return;
    }

    if (isEvaluated) {
      if (/[0-9]/.test(value)) {
        setExpression(value);
      } else {
        setExpression(result + value);
      }
      setResult('');
      setIsEvaluated(false);
      return;
    }

    setExpression((prev) => prev + value);
  };

  const evaluateExpression = (expr: string) => {
    let evalExpr = expr;
    
    // Replace × and ÷ with * and /
    evalExpr = evalExpr.replace(/×/g, '*').replace(/÷/g, '/');
    
    // Replace π and e
    evalExpr = evalExpr.replace(/π/g, 'pi');

    // Auto-close parentheses
    const openParen = (evalExpr.match(/\(/g) || []).length;
    const closeParen = (evalExpr.match(/\)/g) || []).length;
    if (openParen > closeParen) {
      evalExpr += ')'.repeat(openParen - closeParen);
    }

    const roundToZero = (val: number) => Math.abs(val) < 1e-10 ? 0 : val;

    // Custom scope to handle DEG/RAD and other custom functions
    const scope = {
      sin: (x: number) => angleMode === 'DEG' ? roundToZero(Math.sin(x * Math.PI / 180)) : roundToZero(Math.sin(x)),
      cos: (x: number) => angleMode === 'DEG' ? roundToZero(Math.cos(x * Math.PI / 180)) : roundToZero(Math.cos(x)),
      tan: (x: number) => {
        if (angleMode === 'DEG' && Math.abs(x % 180) === 90) throw new Error('Invalid input');
        if (angleMode === 'RAD' && Math.abs(x % Math.PI) === Math.PI / 2) throw new Error('Invalid input');
        return angleMode === 'DEG' ? roundToZero(Math.tan(x * Math.PI / 180)) : roundToZero(Math.tan(x));
      },
      asin: (x: number) => {
        if (x < -1 || x > 1) throw new Error('Invalid input');
        return angleMode === 'DEG' ? Math.asin(x) * 180 / Math.PI : Math.asin(x);
      },
      acos: (x: number) => {
        if (x < -1 || x > 1) throw new Error('Invalid input');
        return angleMode === 'DEG' ? Math.acos(x) * 180 / Math.PI : Math.acos(x);
      },
      atan: (x: number) => angleMode === 'DEG' ? Math.atan(x) * 180 / Math.PI : Math.atan(x),
      log: (x: number) => {
        if (x <= 0) throw new Error('Invalid input');
        return Math.log10(x);
      },
      ln: (x: number) => {
        if (x <= 0) throw new Error('Invalid input');
        return Math.log(x);
      },
      sqrt: (x: number) => {
        if (x < 0) throw new Error('Invalid input');
        return Math.sqrt(x);
      }
    };

    const res = evaluate(evalExpr, scope);
    
    if (typeof res === 'object' || Number.isNaN(Number(res)) || !isFinite(Number(res))) {
      throw new Error('Invalid result');
    }
    
    return res;
  };

  const calculate = () => {
    if (!expression) return;
    try {
      const res = evaluateExpression(expression);
      
      // Format to avoid floating point issues (e.g., 0.1 + 0.2 = 0.30000000000000004)
      const formattedRes = format(res, { precision: 14 });
      
      setResult(formattedRes);
      setHasError(false);
      setIsEvaluated(true);
    } catch (error) {
      setResult('Error');
      setHasError(true);
      setIsEvaluated(true);
    }
  };

  const clear = () => {
    setExpression('');
    setResult('');
    setHasError(false);
    setIsEvaluated(false);
  };

  const backspace = () => {
    if (isEvaluated) {
      clear();
      return;
    }
    setExpression((prev) => prev.slice(0, -1));
  };

  const toggleAngleMode = () => {
    setAngleMode((prev) => (prev === 'DEG' ? 'RAD' : 'DEG'));
  };

  const handleMemory = (action: 'MC' | 'MR' | 'M+' | 'M-') => {
    try {
      const currentValue = result && !hasError ? parseFloat(result) : (expression ? evaluateExpression(expression) : 0);
      
      switch (action) {
        case 'MC':
          setMemory(0);
          break;
        case 'MR':
          handleInput(memory.toString());
          break;
        case 'M+':
          setMemory((prev) => prev + currentValue);
          setIsEvaluated(true);
          break;
        case 'M-':
          setMemory((prev) => prev - currentValue);
          setIsEvaluated(true);
          break;
      }
    } catch (e) {
      setResult('Error');
      setHasError(true);
      setIsEvaluated(true);
    }
  };

  const Button = ({ 
    label, 
    onClick, 
    className = '', 
    variant = 'default' 
  }: { 
    label: React.ReactNode, 
    onClick: () => void, 
    className?: string,
    variant?: 'default' | 'operator' | 'scientific' | 'action' | 'memory'
  }) => {
    const baseStyle = "flex items-center justify-center text-lg sm:text-xl font-medium rounded-xl transition-all duration-150 active:scale-95 select-none";
    
    const variants = {
      default: "bg-[#333333] text-white hover:bg-[#404040]",
      operator: "bg-[#FF9F0A] text-white hover:bg-[#FFB340]",
      scientific: "bg-[#424242] text-white hover:bg-[#505050]",
      action: "bg-[#A5A5A5] text-black hover:bg-[#D4D4D4]",
      memory: "bg-[#2C2C2C] text-[#FF9F0A] hover:bg-[#3C3C3C] text-sm sm:text-base font-semibold",
    };

    return (
      <button 
        onClick={onClick} 
        className={`${baseStyle} ${variants[variant]} ${className}`}
      >
        {label}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-[#121212] flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-4xl bg-[#1E1E1E] rounded-3xl shadow-2xl overflow-hidden border border-[#333333] flex flex-col">
        
        {/* Display Section */}
        <div className="p-6 sm:p-8 bg-[#1A1A1A] border-b border-[#333333] flex flex-col items-end justify-end h-40 sm:h-48 relative">
          <div className="absolute top-4 left-6 flex gap-3">
            <button 
              onClick={toggleAngleMode}
              className="text-xs font-bold tracking-wider text-[#A5A5A5] hover:text-white transition-colors px-2 py-1 rounded bg-[#2C2C2C]"
            >
              {angleMode}
            </button>
            {memory !== 0 && (
              <div className="text-xs font-bold tracking-wider text-[#FF9F0A] px-2 py-1">
                M
              </div>
            )}
          </div>
          
          <div 
            ref={displayRef}
            className="w-full text-right text-2xl sm:text-3xl text-[#A5A5A5] overflow-x-auto whitespace-nowrap scrollbar-hide mb-2 font-mono tracking-tight"
            style={{ scrollBehavior: 'smooth' }}
          >
            {expression || '0'}
          </div>
          <div className={`w-full text-right text-5xl sm:text-6xl font-light overflow-x-auto whitespace-nowrap scrollbar-hide tracking-tight ${hasError ? 'text-red-400' : 'text-white'}`}>
            {result || (isEvaluated ? '0' : '')}
          </div>
        </div>

        {/* Keypad Section */}
        <div className="p-4 sm:p-6 grid grid-cols-4 sm:grid-cols-7 gap-2 sm:gap-3 bg-[#1E1E1E]">
          
          {/* Memory Row (Visible on all sizes, spans full width on mobile) */}
          <div className="col-span-4 sm:col-span-7 grid grid-cols-4 gap-2 sm:gap-3 mb-1 sm:mb-2">
            <Button label="MC" onClick={() => handleMemory('MC')} variant="memory" className="h-10 sm:h-12" />
            <Button label="MR" onClick={() => handleMemory('MR')} variant="memory" className="h-10 sm:h-12" />
            <Button label="M+" onClick={() => handleMemory('M+')} variant="memory" className="h-10 sm:h-12" />
            <Button label="M-" onClick={() => handleMemory('M-')} variant="memory" className="h-10 sm:h-12" />
          </div>

          {/* Scientific Controls (Hidden on small screens, or stacked) */}
          <div className="col-span-4 sm:col-span-3 grid grid-cols-3 gap-2 sm:gap-3 order-2 sm:order-1">
            <Button label="sin" onClick={() => handleInput('sin(')} variant="scientific" className="h-14 sm:h-16" />
            <Button label="cos" onClick={() => handleInput('cos(')} variant="scientific" className="h-14 sm:h-16" />
            <Button label="tan" onClick={() => handleInput('tan(')} variant="scientific" className="h-14 sm:h-16" />
            
            <Button label="asin" onClick={() => handleInput('asin(')} variant="scientific" className="h-14 sm:h-16" />
            <Button label="acos" onClick={() => handleInput('acos(')} variant="scientific" className="h-14 sm:h-16" />
            <Button label="atan" onClick={() => handleInput('atan(')} variant="scientific" className="h-14 sm:h-16" />
            
            <Button label="log" onClick={() => handleInput('log(')} variant="scientific" className="h-14 sm:h-16" />
            <Button label="ln" onClick={() => handleInput('ln(')} variant="scientific" className="h-14 sm:h-16" />
            <Button label="e" onClick={() => handleInput('e')} variant="scientific" className="h-14 sm:h-16" />
            
            <Button label="x²" onClick={() => handleInput('^2')} variant="scientific" className="h-14 sm:h-16" />
            <Button label="xʸ" onClick={() => handleInput('^')} variant="scientific" className="h-14 sm:h-16" />
            <Button label="√" onClick={() => handleInput('sqrt(')} variant="scientific" className="h-14 sm:h-16" />
            
            <Button label="(" onClick={() => handleInput('(')} variant="scientific" className="h-14 sm:h-16" />
            <Button label=")" onClick={() => handleInput(')')} variant="scientific" className="h-14 sm:h-16" />
            <Button label="!" onClick={() => handleInput('!')} variant="scientific" className="h-14 sm:h-16" />
            
            <Button label="π" onClick={() => handleInput('π')} variant="scientific" className="h-14 sm:h-16" />
            <Button label="%" onClick={() => handleInput('%')} variant="scientific" className="h-14 sm:h-16" />
            <Button label="EXP" onClick={() => handleInput('E')} variant="scientific" className="h-14 sm:h-16" />
          </div>

          {/* Standard Controls */}
          <div className="col-span-4 sm:col-span-4 grid grid-cols-4 gap-2 sm:gap-3 order-1 sm:order-2 mb-4 sm:mb-0">
            <Button label="AC" onClick={clear} variant="action" className="h-14 sm:h-16" />
            <Button label={<Delete size={24} />} onClick={backspace} variant="action" className="h-14 sm:h-16" />
            <Button label="÷" onClick={() => handleInput('÷')} variant="operator" className="h-14 sm:h-16" />
            <Button label="×" onClick={() => handleInput('×')} variant="operator" className="h-14 sm:h-16" />
            
            <Button label="7" onClick={() => handleInput('7')} className="h-14 sm:h-16" />
            <Button label="8" onClick={() => handleInput('8')} className="h-14 sm:h-16" />
            <Button label="9" onClick={() => handleInput('9')} className="h-14 sm:h-16" />
            <Button label="-" onClick={() => handleInput('-')} variant="operator" className="h-14 sm:h-16" />
            
            <Button label="4" onClick={() => handleInput('4')} className="h-14 sm:h-16" />
            <Button label="5" onClick={() => handleInput('5')} className="h-14 sm:h-16" />
            <Button label="6" onClick={() => handleInput('6')} className="h-14 sm:h-16" />
            <Button label="+" onClick={() => handleInput('+')} variant="operator" className="h-14 sm:h-16" />
            
            <Button label="1" onClick={() => handleInput('1')} className="h-14 sm:h-16" />
            <Button label="2" onClick={() => handleInput('2')} className="h-14 sm:h-16" />
            <Button label="3" onClick={() => handleInput('3')} className="h-14 sm:h-16" />
            <Button label="=" onClick={calculate} variant="operator" className="h-14 sm:h-16 row-span-2" />
            
            <Button label="0" onClick={() => handleInput('0')} className="h-14 sm:h-16 col-span-2" />
            <Button label="." onClick={() => handleInput('.')} className="h-14 sm:h-16" />
          </div>

        </div>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        .scrollbar-hide::-webkit-scrollbar {
            display: none;
        }
        .scrollbar-hide {
            -ms-overflow-style: none;
            scrollbar-width: none;
        }
      `}} />
    </div>
  );
}

