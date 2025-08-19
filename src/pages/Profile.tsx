import { Header } from "@/components/Header";
import { ProfileSection } from "@/components/ProfileSection";
import { BottomNavigation } from "@/components/BottomNavigation";

const Profile = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Mobile container */}
      <div className="max-w-md mx-auto min-h-screen bg-background">
        <Header />
        
        <div className="px-6 space-y-6 pb-24">
          <ProfileSection />
        </div>
        
        <BottomNavigation />
      </div>
    </div>
  );
};

export default Profile;