import React, { useState, useEffect, useRef } from "react";
import PageHeader from "../../components/common/PageHeader";
import Button from "../../components/common/Button";
import Spinner from "../../components/common/Spinner";
import authService from "../../services/authService";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";
import { User, Mail, Lock, Camera, ImagePlus, UserRound, X, Loader2 } from "lucide-react";

// ==========================================
// PROFILE PICTURE SECTION
// ==========================================

const ProfilePictureSection = () => {
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [uploading, setUploading] = useState(false);

  const MAX_FILE_SIZE = 5 * 1024 * 1024;

  // Clean up temporary preview URL
  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Handle image selection
  const handleImageSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    // Validate image format
    if (!allowedTypes.includes(file.type)) {
      toast.error("Please select a JPG, PNG or WEBP image.");
      event.target.value = "";
      return;
    }

    // Validate image size
    if (file.size > MAX_FILE_SIZE) {
      toast.error("Image size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    // Store selected image and generate temporary preview URL
    setSelectedImage(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  // Cancel selected image
  const handleCancelSelection = () => {
    setSelectedImage(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Upload profile picture
  const handleProfileImageUpload = async () => {
    if (!selectedImage) {
      toast.error("Please select an image first.");
      return;
    }

    try {
      setUploading(true);

      // Upload selected image to backend
      const result = await authService.uploadProfileImage(selectedImage);
      const uploadedUser = result?.data ?? result;
      const newProfileImage = uploadedUser?.profileImage;

      if (!newProfileImage) {
        throw new Error("Profile picture URL was not returned by the server.");
      }

      // Update global AuthContext state
      updateUser({ profileImage: newProfileImage });

      // Clear selected image and preview
      setSelectedImage(null);
      setPreviewUrl(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      toast.success("Profile picture updated successfully!");
    } catch (error) {
      console.error("Profile picture upload error:", error.message);
      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Failed to upload profile picture."
      );
    } finally {
      setUploading(false);
    }
  };

  // Show preview when selected, otherwise show saved profile picture
  const displayedImage = previewUrl || user?.profileImage;

  return (
    <div className="bg-white border border-neutral-200 rounded-lg p-6">
      {/* Section heading */}
      <h3 className="text-lg font-semibold text-neutral-900 mb-2">Profile Picture</h3>
      <p className="text-sm text-neutral-500 mb-6">
        Manage your profile photo and personalize your account.
      </p>

      {/* Profile image and controls */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
        {/* Profile image preview */}
        <div className="w-28 h-28 shrink-0 rounded-full overflow-hidden flex items-center justify-center bg-gradient-to-br from-emerald-400 to-teal-500 border-4 border-neutral-100 shadow-sm">
          {displayedImage ? (
            <img src={displayedImage} alt="Profile" className="w-full h-full object-cover" />
          ) : (
            <UserRound size={46} className="text-white" />
          )}
        </div>

        {/* Upload information and buttons */}
        <div className="flex-1 w-full text-center sm:text-left">
          <h4 className="text-base font-semibold text-neutral-900">
            {selectedImage ? "Preview your new photo" : "Your profile photo"}
          </h4>
          <p className="text-sm text-neutral-500 mt-1">
            {selectedImage ? selectedImage.name : "Choose a photo that represents you."}
          </p>

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImageSelect}
            className="hidden"
            disabled={uploading}
          />

          {/* Action buttons */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-4">
            {/* Choose / Change Photo */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-neutral-100 text-neutral-700 text-sm font-medium hover:bg-neutral-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Camera size={17} />
              {user?.profileImage || selectedImage ? "Change Photo" : "Choose Photo"}
            </button>

            {/* Upload button */}
            {selectedImage && (
              <button
                type="button"
                onClick={handleProfileImageUpload}
                disabled={uploading}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {uploading ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <ImagePlus size={17} />
                    Upload Photo
                  </>
                )}
              </button>
            )}

            {/* Cancel button */}
            {selectedImage && !uploading && (
              <button
                type="button"
                onClick={handleCancelSelection}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-neutral-200 text-neutral-600 text-sm font-medium hover:bg-neutral-50 transition-colors cursor-pointer"
              >
                <X size={16} />
                Cancel
              </button>
            )}
          </div>

          {/* Image requirements */}
          <p className="text-xs text-neutral-400 mt-4">
            Supported formats: JPG, PNG and WEBP. Maximum file size: 5 MB.
          </p>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// MAIN PROFILE PAGE
// ==========================================

const ProfilePage = () => {
  const [loading, setLoading] = useState(true);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  // Fetch profile information
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data } = await authService.getProfile();
        setUsername(data.userName);
        setEmail(data.email);
      } catch (error) {
        toast.error("Failed to fetch profile data.");
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // Handle password change
  const handleChangePassword = async (e) => {
    e.preventDefault();

    if (newPassword !== confirmNewPassword) {
      toast.error("New passwords do not match.");
      return;
    }

    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters long.");
      return;
    }

    setPasswordLoading(true);

    try {
      await authService.changePassword({ currentPassword, newPassword });
      toast.success("Password changed successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Failed to change password."
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  if (loading) {
    return <Spinner />;
  }

  return (
    <div>
      <PageHeader title="Profile Settings" />

      <div className="space-y-8">
        {/* PROFILE PICTURE SECTION */}
        <ProfilePictureSection />

        {/* USER INFORMATION DISPLAY */}
        <div className="relative z-1 bg-white border border-neutral-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-neutral-900 mb-4">User Information</h3>

          <div className="space-y-4">
            {/* Username */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">Username</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="h-4 w-4 text-neutral-400" />
                </div>
                <p className="w-full h-9 pl-9 pr-3 pt-2 border border-neutral-200 rounded-lg bg-neutral-50 text-sm text-neutral-900">
                  {username}
                </p>
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">Email Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-4 w-4 text-neutral-400" />
                </div>
                <p className="w-full h-9 pl-9 pr-3 pt-2 border border-neutral-200 rounded-lg bg-neutral-50 text-sm text-neutral-900">
                  {email}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* CHANGE PASSWORD FORM */}
        <div className="relative z-1 bg-white border border-neutral-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-neutral-900 mb-4">Change Password</h3>

          <form onSubmit={handleChangePassword} className="space-y-4">
            {/* Current Password */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">Current Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-neutral-400" />
                </div>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  className="w-full h-9 pl-9 pr-3 border border-neutral-200 rounded-lg bg-white text-sm text-neutral-900 placeholder-neutral-400 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">New Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-neutral-400" />
                </div>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  className="w-full h-9 pl-9 pr-3 border border-neutral-200 rounded-lg bg-white text-sm text-neutral-900 placeholder-neutral-400 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Confirm New Password */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">Confirm New Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-neutral-400" />
                </div>
                <input
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  required
                  className="w-full h-9 pl-9 pr-3 border border-neutral-200 rounded-lg bg-white text-sm text-neutral-900 placeholder-neutral-400 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Submit button */}
            <div className="flex justify-end">
              <Button type="submit" disabled={passwordLoading}>
                {passwordLoading ? "Changing..." : "Change Password"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;