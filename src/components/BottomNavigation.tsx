import { Home, Target, Dumbbell, User } from "lucide-react";
import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

const navItems = [
  { id: "home", label: "Home", icon: Home, path: "/" },
  { id: "goals", label: "Metas", icon: Target, path: "/metas" },
  { id: "exercises", label: "Exercicios", icon: Dumbbell, path: "/exercicios" },
  { id: "profile", label: "Perfil", icon: User, path: "/perfil" },
];

export function BottomNavigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border">
      <div className="flex items-center justify-around py-2">
        {navItems.map((item) => {
          const IconComponent = item.icon;
          const isActive = currentPath === item.path;
          
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.path)}
              className={`flex flex-col items-center space-y-1 p-2 rounded-lg transition-colors ${
                isActive 
                  ? "text-nutrition-primary" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <IconComponent className="h-6 w-6" />
              <span className="text-xs font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}