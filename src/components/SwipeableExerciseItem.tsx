import * as React from "react";
import { Activity, Zap, Trash2 } from "lucide-react";
import { Calendar } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { format, parseISO } from "date-fns";
import { isTodayInTimezone } from "@/lib/timezone";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

interface Exercise {
  id: string;
  nome_exercicio: string;
  duracao_minutos: number | null;
  calorias_gastas: number | null;
  criado_em: string | null;
  usuario_id: string;
}

interface SwipeableExerciseItemProps {
  exercise: Exercise;
  onDelete: (id: string) => void;
}

export function SwipeableExerciseItem({ exercise, onDelete }: SwipeableExerciseItemProps) {
  const [translateX, setTranslateX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [showDeleteButton, setShowDeleteButton] = useState(false);
  const dragStartX = useRef(0);
  const currentX = useRef(0);
  const itemRef = useRef<HTMLDivElement>(null);

  const exerciseDateTime = exercise.criado_em || new Date().toISOString();
  const isFromToday = isTodayInTimezone(exerciseDateTime);

  const handleStart = (clientX: number) => {
    setIsDragging(true);
    dragStartX.current = clientX;
    currentX.current = translateX;
  };

  const handleMove = (clientX: number) => {
    if (!isDragging) return;

    const deltaX = clientX - dragStartX.current;
    const newTranslateX = currentX.current + deltaX;
    
    // Apenas permite arrastar para a esquerda (valores negativos)
    if (newTranslateX <= 0) {
      setTranslateX(Math.max(newTranslateX, -100)); // Máximo de 100px para a esquerda
    }
  };

  const handleEnd = () => {
    setIsDragging(false);
    
    // Se arrastou mais de 50px para a esquerda, mostra o botão de delete
    if (translateX <= -50) {
      setTranslateX(-80);
      setShowDeleteButton(true);
    } else {
      setTranslateX(0);
      setShowDeleteButton(false);
    }
  };

  const handleDelete = async () => {
    await onDelete(exercise.id);
    // Reset do estado após delete
    setTranslateX(0);
    setShowDeleteButton(false);
  };

  const resetPosition = () => {
    setTranslateX(0);
    setShowDeleteButton(false);
  };

  // Mouse events
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    handleStart(e.clientX);
  };

  // Touch events
  const handleTouchStart = (e: React.TouchEvent) => {
    handleStart(e.touches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    handleMove(e.touches[0].clientX);
  };

  const handleTouchEnd = () => {
    handleEnd();
  };

  // Global mouse events
  useEffect(() => {
    if (isDragging) {
      const handleGlobalMouseMove = (e: MouseEvent) => {
        handleMove(e.clientX);
      };

      const handleGlobalMouseUp = () => {
        handleEnd();
      };

      document.addEventListener('mousemove', handleGlobalMouseMove);
      document.addEventListener('mouseup', handleGlobalMouseUp);

      return () => {
        document.removeEventListener('mousemove', handleGlobalMouseMove);
        document.removeEventListener('mouseup', handleGlobalMouseUp);
      };
    }
  }, [isDragging, translateX]);

  // Click fora para resetar posição
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (showDeleteButton && itemRef.current && !itemRef.current.contains(e.target as Node)) {
        resetPosition();
      }
    };

    if (showDeleteButton) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showDeleteButton]);

  return (
    <div ref={itemRef} className="relative overflow-hidden rounded-xl bg-card">
      {/* Delete Button Background */}
      <div className="absolute right-0 top-0 h-full w-20 bg-destructive flex items-center justify-center">
        <button
          onClick={handleDelete}
          className="text-destructive-foreground hover:text-white transition-colors"
          disabled={!showDeleteButton}
        >
          <Trash2 className="h-5 w-5" />
        </button>
      </div>

      {/* Main Content */}
      <div
        className={cn(
          "bg-card p-4 space-y-3 transition-transform",
          isDragging ? "duration-0" : "duration-300 ease-out"
        )}
        style={{ transform: `translateX(${translateX}px)` }}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="flex items-center space-x-4">
          <div className="p-3 rounded-xl bg-background">
            <Activity className="h-6 w-6 text-chart-3" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-lg font-medium text-foreground">
                  {exercise.nome_exercicio}
                </div>
                <div className="text-muted-foreground">
                  {exercise.duracao_minutos} min
                </div>
              </div>
              {exercise.calorias_gastas && (
                <div className="text-right">
                  <div className="text-lg font-bold text-chart-3 flex items-center gap-1">
                    <Zap className="h-4 w-4" />
                    {exercise.calorias_gastas}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    kcal (IA)
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span>
            {isFromToday 
              ? "Hoje" 
              : format(parseISO(exerciseDateTime), "dd 'de' MMMM", { locale: ptBR })
            }
            {" às "}
            {format(parseISO(exerciseDateTime), "HH:mm")}
          </span>
        </div>
      </div>
    </div>
  );
}