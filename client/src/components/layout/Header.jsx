import React from "react";
import { useAuth } from "../../context/AuthContext";
import { Bell, User, Menu } from "lucide-react";
import { AuroraText } from "../ui/aurora-text"
import { Link, Navigate } from "react-router-dom";

const Header = ({ toggleSidebar }) => {
    const { user } = useAuth();

    return (
        <header className="sticky top-0 z-40 w-full h-16 bg-white/90 backdrop-blur-xl border-b border-slate-200/60">
            <div className="flex items-center justify-between h-full px-6">
                {/* Mobile Menu Button */}
                <button
                    onClick={toggleSidebar}
                    className="md:hidden inline-flex items-center justify-center w-10 h-10 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all duration-200"
                    aria-label="Toggle sidebar"
                >
                    <Menu size={24} />
                </button>

                <AuroraText className="text-2xl font-extrabold hidden sm:inline-block" speed={1.2}>KnowledgeStack</AuroraText>

                <div className=" hidden md:block"></div>

                <div className="flex items-center gap-3">
                    <button className=" relative inline-flex items-center justify-center w-10 h-10 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all duration-200 group cursor-pointer">
                        <Bell size={20} strokeWidth={2} className="group-hover:scale-100 transition-transform duration-200" />
                        <span className=" absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full ring-2 ring-white"></span>
                    </button>

                    {/* User Profile */}
                    <Link to="/profile" >
                        <div className=" flex items-center gap-3 pl-3 border-l border-slate-200/80">
                            <div className="flex items-center gap-3 px-3 py-1.5 rounded-xl hover:bg-slate-50 transition-colors duration-200 cursor-pointer group">
                                <div className="w-9 h-9 rounded-xl overflow-hidden bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white shadow-md shadow-slate-500/20 group-hover:shadow-lg group-hover:shadow-slate-500/30 transition-all duration-200">
                                    {user?.profileImage ? (
                                        <img
                                            src={user.profileImage}
                                            alt="Profile"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <User size={18} strokeWidth={2.5} />
                                    )}
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-slate-900">
                                        {user?.userName || 'User'}
                                    </p>
                                    <p className="text-xs text-slate-900">
                                        {user?.email || 'user@example.com'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </Link>
                </div>
            </div>
        </header>
    );
};

export default Header;