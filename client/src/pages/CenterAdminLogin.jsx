import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuth from '../hooks/useAuth';
import { centerAdminLogin } from '../api/centerAdminApi';

const CenterAdminLogin = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      const res = await centerAdminLogin(data);
      login(
        {
          username: res.data.username,
          centerCode: res.data.centerCode,
          role: 'center-admin'
        },
        res.data.token
      );
      toast.success('Login Successful');
      navigate('/center-admin/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid Credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="bg-gray-800 text-white text-center py-6 px-6 border-b-4 border-blue-500">
          <div className="flex justify-center mb-3">
            <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-2xl font-bold shadow-lg">
              🏫
            </div>
          </div>
          <h1 className="text-xl font-bold font-serif tracking-wide">CENTER ADMIN PORTAL</h1>
          <p className="text-sm text-gray-300 mt-1">Exam Center Staff Access</p>
        </div>

        {/* Form */}
        <div className="p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Username</label>
              <input
                type="text"
                {...register('username', { required: 'Username is required' })}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none bg-gray-50"
                placeholder="Enter your username"
              />
              {errors.username && <p className="text-red-500 text-xs mt-1">{errors.username.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password', { required: 'Password is required' })}
                  className="w-full p-3 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none bg-gray-50"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
                >
                  {showPassword ? '👁️' : '🙈'}
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-bold shadow-lg disabled:bg-gray-400 transition-colors"
            >
              {loading ? 'Authenticating...' : 'Login to Dashboard'}
            </button>

          </form>
        </div>

      </div>
    </div>
  );
};

export default CenterAdminLogin;
