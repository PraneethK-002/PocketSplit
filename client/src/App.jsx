import {BrowserRouter,Routes,Route,Navigate} from "react-router-dom";
import {AuthProvider} from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Groups from "./pages/Groups";
import CreateGroup from "./pages/CreateGroup";
import GroupDetails from "./pages/GroupDetails";
import AddExpense from "./pages/AddExpense";
export default function App(){return <AuthProvider><BrowserRouter><Navbar/><Routes>
<Route path="/" element={<Navigate to="/dashboard"/>}/><Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/>
<Route path="/dashboard" element={<ProtectedRoute><Dashboard/></ProtectedRoute>}/><Route path="/groups" element={<ProtectedRoute><Groups/></ProtectedRoute>}/>
<Route path="/groups/create" element={<ProtectedRoute><CreateGroup/></ProtectedRoute>}/><Route path="/groups/:id" element={<ProtectedRoute><GroupDetails/></ProtectedRoute>}/>
<Route path="/groups/:id/expenses/add" element={<ProtectedRoute><AddExpense/></ProtectedRoute>}/></Routes></BrowserRouter></AuthProvider>}
