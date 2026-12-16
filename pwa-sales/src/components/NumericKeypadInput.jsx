import { useEffect, useRef, useState } from "react";

const KEYPAD_WIDTH = 224;
const KEYPAD_HEIGHT = 320;
const MOBILE_POINTER_QUERY = "(pointer: coarse)";

export default function NumericKeypadInput({
  name,
  value,
  onChange,
  inputMode = "numeric",
  onFocus,
  onBlur,
  className,
  ...inputProps
}) {
  const inputRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ top: 8, left: 8 });
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia?.(MOBILE_POINTER_QUERY).matches
  );

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;

    const mediaQuery = window.matchMedia(MOBILE_POINTER_QUERY);
    const updateDeviceType = () => setIsMobile(mediaQuery.matches);
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", updateDeviceType);
      return () => mediaQuery.removeEventListener("change", updateDeviceType);
    }

    mediaQuery.addListener(updateDeviceType);
    return () => mediaQuery.removeListener(updateDeviceType);
  }, []);

  const updatePosition = (input) => {
    const bounds = input.getBoundingClientRect();
    const gap = 8;
    const maxLeft = Math.max(gap, window.innerWidth - KEYPAD_WIDTH - gap);
    const top =
      window.innerHeight - bounds.bottom >= KEYPAD_HEIGHT + gap
        ? bounds.bottom + gap
        : Math.max(gap, bounds.top - KEYPAD_HEIGHT - gap);

    setPosition({
      top,
      left: Math.min(Math.max(bounds.left, gap), maxLeft),
    });
  };

  const updateValue = (nextValue) => {
    onChange({ target: { name, value: nextValue } });
    inputRef.current?.focus();
  };

  const appendDigit = (digit) => {
    const currentValue = String(value ?? "");

    if (digit === "." && currentValue.includes(".")) return;
    const nextValue =
      currentValue === "0" && digit !== "."
        ? digit
        : currentValue === "" && digit === "."
          ? "0."
          : `${currentValue}${digit}`;

    updateValue(nextValue);
  };

  const handleFocus = (event) => {
    if (isMobile) {
      setIsOpen(false);
    } else {
      updatePosition(event.currentTarget);
      setIsOpen(true);
    }
    onFocus?.(event);
  };

  const keypadButtonProps = {
    onMouseDown: (event) => event.preventDefault(),
    className:
      "min-h-11 rounded-lg border border-gray-200 bg-white text-lg font-semibold shadow-sm hover:bg-indigo-50 active:bg-indigo-100",
    type: "button",
  };

  return (
    <>
      <input
        {...inputProps}
        type={
          inputProps.type === "number" && !isMobile
            ? "text"
            : inputProps.type
        }
        ref={inputRef}
        name={name}
        value={value ?? ""}
        onChange={onChange}
        onFocus={handleFocus}
        onClick={(event) => {
          if (!isOpen && !isMobile) handleFocus(event);
        }}
        onBlur={(event) => {
          setIsOpen(false);
          onBlur?.(event);
        }}
        inputMode={inputMode}
        className={className}
      />
      {isOpen && !isMobile && (
        <div
          role="dialog"
          aria-label="Numeric keypad"
          style={{ top: position.top, left: position.left }}
          className="fixed z-[100] w-56 max-w-[calc(100vw-1rem)] max-h-[calc(100vh-1rem)] overflow-y-auto rounded-xl border border-gray-200 bg-gray-50 p-3 shadow-2xl"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-gray-700">លេខ</span>
            <div className="flex gap-2">
              <button
                {...keypadButtonProps}
                aria-label="Clear value"
                className={`${keypadButtonProps.className} min-h-0 px-3 py-1 text-sm`}
                onClick={() => updateValue("")}
              >
                C
              </button>
              <button
                {...keypadButtonProps}
                aria-label="Close numeric keypad"
                className={`${keypadButtonProps.className} min-h-0 px-3 py-1 text-sm`}
                onClick={() => setIsOpen(false)}
              >
                ×
              </button>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
              <button
                key={digit}
                {...keypadButtonProps}
                onClick={() => appendDigit(digit)}
              >
                {digit}
              </button>
            ))}
            <button {...keypadButtonProps} onClick={() => appendDigit(".")}>
              .
            </button>
            <button {...keypadButtonProps} onClick={() => appendDigit("0")}>
              0
            </button>
            <button
              {...keypadButtonProps}
              aria-label="Backspace"
              onClick={() =>
                updateValue(String(value ?? "").slice(0, -1))
              }
            >
              លុប
            </button>
          </div>
        </div>
      )}
    </>
  );
}
