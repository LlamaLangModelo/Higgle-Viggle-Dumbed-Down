import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

const Layout = () => {
  return (
    <div className="flex h-screen bg-[#0A0F1E]" data-testid="main-layout">
      <Sidebar />
      <main className="flex-1 ml-64 overflow-y-auto" data-testid="main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;