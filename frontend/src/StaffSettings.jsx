import Layout from "./Layout";
import { AccountCard, ProfileCard } from "./AccountParts";

// staff settings, figma S10: who you are and where you work, then the account buttons
function StaffSettings() {
    const workArea = localStorage.getItem("workArea");
    const restaurantName = localStorage.getItem("restaurantName");
    const subtitle = ["Staff", workArea, restaurantName].filter(Boolean).join(" · ");

    return (
        <Layout title="Settings">
            <div className="settings-page">
                <h1>Settings</h1>
                <ProfileCard subtitle={subtitle} />
                <AccountCard />
            </div>
        </Layout>
    );
}

export default StaffSettings;
