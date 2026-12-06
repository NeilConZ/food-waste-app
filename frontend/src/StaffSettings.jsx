import Layout from "./Layout";
import AccountCards from "./AccountCards";

// staff only have their own name and password to change
function StaffSettings() {
    return (
        <Layout title="Settings">
            <div className="settings-page">
                <h1>Settings</h1>
                <AccountCards />
            </div>
        </Layout>
    );
}

export default StaffSettings;
