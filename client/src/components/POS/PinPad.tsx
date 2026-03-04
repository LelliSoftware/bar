import { useState } from "react";
import { Delete } from "lucide-react";
import { cn } from "@/lib/utils";

export function PinPad({ onComplete, isPending }: { onComplete: (pin: string) => void, isPending?: boolean }) {
  const [pin, setPin] = useState("");

  const handlePress = (num: string) => {
    if (pin.length < 5) {
      const newPin = pin + num;
      setPin(newPin);
      if (newPin.length === 5) {
        onComplete(newPin);
        setTimeout(() => setPin(""), 500); // Reset after brief pause
      }
    }
  };

  const handleDelete = () => {
    setPin(prev => prev.slice(0, -1));
  };

  return (
    <div className="w-full max-w-xs mx-auto">
      <div className="mb-8 flex justify-center gap-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <div 
            key={i} 
            className={cn(
              "w-12 h-14 rounded-2xl flex items-center justify-center text-3xl font-bold transition-all duration-200 border-2",
              pin.length > i 
                ? "border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-105" 
                : "border-border bg-card text-muted-foreground"
            )}
          >
            {pin.length > i ? "•" : ""}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
          <button
            key={num}
            onClick={() => handlePress(num.toString())}
            disabled={isPending}
            className="h-16 rounded-2xl bg-card border border-border/50 text-2xl font-bold text-foreground hover:bg-primary/5 hover:border-primary/30 hover:text-primary transition-all active:scale-95"
          >
            {num}
          </button>
        ))}
        <div className="col-start-2">
          <button
            onClick={() => handlePress("0")}
            disabled={isPending}
            className="h-16 w-full rounded-2xl bg-card border border-border/50 text-2xl font-bold text-foreground hover:bg-primary/5 hover:border-primary/30 hover:text-primary transition-all active:scale-95"
          >
            0
          </button>
        </div>
        <div className="col-start-3">
          <button
            onClick={handleDelete}
            disabled={isPending || pin.length === 0}
            className="h-16 w-full flex items-center justify-center rounded-2xl bg-rose-50 border border-rose-100 text-rose-500 hover:bg-rose-100 transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
}
