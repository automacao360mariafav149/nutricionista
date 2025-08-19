import { Header } from "@/components/Header";
import { CalorieBalance } from "@/components/CalorieBalance";
import { Goals } from "@/components/Goals";
import { WaterIntake } from "@/components/WaterIntake";
import { RecentActivities } from "@/components/RecentActivities";
import { BodyAnalysis } from "@/components/BodyAnalysis";
import { BottomNavigation } from "@/components/BottomNavigation";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Mobile container */}
      <div className="max-w-md mx-auto min-h-screen bg-background">
        <Header />
        
        <div className="px-6 space-y-6 pb-24">
          <CalorieBalance />
          
          <Goals />
          
          <WaterIntake />
          
          <RecentActivities />
          
          <BodyAnalysis />
        </div>
        
        <BottomNavigation />
      </div>
    </div>
  );
};

export default Index;
