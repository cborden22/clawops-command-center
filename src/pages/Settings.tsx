import { defined } from "@/lib/utils";
import type React from "react";
import { useState, useEffect, useRef } from "react";
import { useReminderPreferences } from "@/hooks/useReminderPreferences";
import { useAuth } from "@/contexts/AuthContext";
import { useAppSettings } from "@/contexts/AppSettingsContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PrivacyDataSection } from "@/components/settings/PrivacyDataSection";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { QRCodeSVG } from "qrcode.react";
import { 
  User, 
  Settings as SettingsIcon, 
  Key,
  Shield, 
  Save,
  Building2,
  DollarSign,
  Eye,
  EyeOff,
  Bell,
  MessageSquare,
  QrCode,
  Upload,
  Trash2,
  ChevronRight,
  ChevronLeft,
  CreditCard,
  Car,
  Warehouse,
  Gamepad2,
  Plug,
} from "lucide-react";
import { useNavigate } from "@/lib/router-compat";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { VehicleManager } from "@/components/settings/VehicleManager";
import { MachineTypeManager } from "@/components/settings/MachineTypeManager";
import { BudgetManager } from "@/components/settings/BudgetManager";
import { NayaxSyncCard } from "@/components/settings/NayaxSyncCard";

import { FeedbackDialog } from "@/components/shared/FeedbackDialog";
import { useQRLogo } from "@/hooks/useQRLogo";
import { SubscriptionManager } from "@/components/settings/SubscriptionManager";
import { PageHeader } from "@/components/shared/PageHeader";
import { HelpTooltip } from "@/components/shared/HelpTooltip";
import { useSyncedTab } from "@/hooks/useSyncedTab";


export default function Settings() {
  const [activeTab, setActiveTab] = useSyncedTab("home", ["home", "account", "business", "preferences", "vehicles", "machine-types", "integrations", "subscription", "privacy", "app", "profile", "security"]);
  const navigate = useNavigate();
  const activeSection = activeTab === "profile" || activeTab === "security" ? "account" : activeTab === "app" ? "preferences" : activeTab;
  const { user } = useAuth();
  const { settings: appSettings, updateSetting, isLoaded } = useAppSettings();
  
  // Profile state
  const [fullName, setFullName] = useState("");
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  
  // App Settings saving state
  
  
  const {
    preferences: reminderPrefs,
    isLoaded: reminderPrefsLoaded,
    updatePreferences: updateReminderPrefs,
  } = useReminderPreferences();

  // Email notification preferences
  const [emailNotificationsEnabled, setEmailNotificationsEnabled] = useState(true);
  const [isLoadingNotificationPref, setIsLoadingNotificationPref] = useState(true);
  
  // Security state - OTP flow
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // QR Logo
  const { logoUrl: qrLogoUrl, isUploading: isUploadingLogo, uploadLogo, removeLogo } = useQRLogo();
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Feedback dialog state
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  // Load profile from user metadata and notification preference
  useEffect(() => {
    if (user) {
      setFullName(user.user_metadata?.["full_name"] || "");
      
      // Load email notification preference from profiles table
      const loadNotificationPref = async () => {
        try {
          const { data } = await supabase
            .from("profiles")
            .select("email_notifications_enabled")
            .eq("user_id", user.id)
            .single();
          
          if (data) {
            setEmailNotificationsEnabled(data.email_notifications_enabled ?? true);
          }
        } catch (error) {
          console.error("Error loading notification preference:", error);
        } finally {
          setIsLoadingNotificationPref(false);
        }
      };
      
      loadNotificationPref();
    }
  }, [user]);

  const handleToggleEmailNotifications = async (checked: boolean) => {
    if (!user) return;
    
    setEmailNotificationsEnabled(checked);
    
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ 
          email_notifications_enabled: checked,
          updated_at: new Date().toISOString() 
        })
        .eq("user_id", user.id);
      
      if (error) throw error;
      
      toast({
        title: checked ? "Notifications Enabled" : "Notifications Disabled",
        description: checked 
          ? "You'll receive email notifications for maintenance reports." 
          : "Email notifications have been turned off.",
      });
    } catch (error) {
      console.error("Error updating notification preference:", error);
      setEmailNotificationsEnabled(!checked); // Revert on error
      toast({
        title: "Error",
        description: "Failed to update notification preference.",
        variant: "destructive",
      });
    }
  };


  const handleToggleDarkMode = (checked: boolean) => {
    updateSetting("darkMode", checked);
    toast({
      title: checked ? "Dark Mode Enabled" : "Light Mode Enabled",
      description: `The interface is now in ${checked ? "dark" : "light"} mode.`,
    });
  };

  const handleToggleCompactView = (checked: boolean) => {
    updateSetting("compactView", checked);
    toast({
      title: checked ? "Compact View Enabled" : "Standard View Enabled",
      description: `The interface is now in ${checked ? "compact" : "standard"} mode.`,
    });
  };

  const handleToggleAutoBackup = (checked: boolean) => {
    updateSetting("autoBackup", checked);
    toast({
      title: checked ? "Auto Backup Enabled" : "Auto Backup Disabled",
      description: checked 
        ? "Your data will be automatically backed up." 
        : "Automatic backups have been disabled.",
    });
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    
    setIsUpdatingProfile(true);
    try {
      // Update user metadata in Supabase Auth
      const { error: authError } = await supabase.auth.updateUser({
        data: { full_name: fullName }
      });
      
      if (authError) throw authError;

      // Also update the profiles table
      const { error: profileError } = await supabase
        .from("profiles")
        .upsert(defined({
          user_id: user.id,
          full_name: fullName,
          email: user.email,
          updated_at: new Date().toISOString(),
        }), { onConflict: "user_id" });

      if (profileError) throw profileError;

      toast({
        title: "Profile Updated",
        description: "Your profile has been saved successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUpdatingProfile(false);
    }
  };


  const getSafeErrorMessage = (error: Error | any): string => {
    const message = error?.message?.toLowerCase() || "";
    const code = error?.code || "";
    
    if (message.includes("invalid") && message.includes("otp")) {
      return "Invalid verification code. Please check and try again.";
    }
    if (message.includes("expired")) {
      return "Verification code expired. Please request a new one.";
    }
    if (message.includes("same_password") || code === "same_password" || message.includes("different")) {
      return "New password must be different from your current password.";
    }
    if (message.includes("weak_password") || message.includes("too weak")) {
      return "Password is too weak. Please choose a stronger password.";
    }
    if (message.includes("password")) {
      return "Password update failed. Please try again.";
    }
    return "An error occurred. Please try again.";
  };

  // Request OTP for password change
  const handleRequestOtp = async () => {
    if (!newPassword || !confirmPassword) {
      toast({
        title: "Enter New Password",
        description: "Please enter your new password before requesting a code.",
        variant: "destructive",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      toast({
        title: "Passwords Don't Match",
        description: "New password and confirmation must match.",
        variant: "destructive",
      });
      return;
    }

    if (newPassword.length < 6) {
      toast({
        title: "Password Too Short",
        description: "Password must be at least 6 characters.",
        variant: "destructive",
      });
      return;
    }

    setIsSendingOtp(true);
    try {
      const { error } = await supabase.auth.reauthenticate();
      if (error) throw error;
      
      setOtpSent(true);
      toast({
        title: "Code Sent",
        description: "Check your email for an 8-digit verification code.",
      });
    } catch (error: any) {
      toast({
        title: "Failed to Send Code",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Update password with OTP nonce
  const handleUpdatePassword = async () => {
    if (!otpCode || otpCode.length < 8) {
      toast({
        title: "Enter Verification Code",
        description: "Please enter the 8-digit code from your email.",
        variant: "destructive",
      });
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
        nonce: otpCode
      });

      if (error) throw error;

      // Success - clear all fields
      setNewPassword("");
      setConfirmPassword("");
      setOtpCode("");
      setOtpSent(false);
      
      toast({
        title: "Password Updated",
        description: "Your password has been changed successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: getSafeErrorMessage(error),
        variant: "destructive",
      });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!confirm("Are you sure you want to delete your account? This action cannot be undone.")) {
      return;
    }

    toast({
      title: "Account deletion",
      description: "Please contact support to delete your account.",
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Settings" />

      {(() => {
        const sections: Record<string, { title: string; content: React.ReactNode }> = {
          account: { title: "Account", content: <>
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5 text-primary" />
                Profile Information
              </CardTitle>
              <CardDescription>
                Update your personal information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={user?.email || ""}
                  disabled
                  className="bg-muted/50"
                />
                <p className="text-xs text-muted-foreground">
                  Email cannot be changed
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  maxLength={100}
                />
              </div>

              <Button 
                onClick={handleSaveProfile} 
                disabled={isUpdatingProfile}
                className="gap-2"
              >
                <Save className="h-4 w-4" />
                {isUpdatingProfile ? "Saving..." : "Save Changes"}
              </Button>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5 text-primary" />
                Password
              </CardTitle>
              <CardDescription>
                Update your password using email verification
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Step 1: New Password Fields */}
              <div className="space-y-2">
                <Label htmlFor="newPassword">New Password</Label>
                <div className="relative">
                  <Input
                    id="newPassword"
                    type={showNewPassword ? "text" : "password"}
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="pr-10"
                    disabled={otpSent}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showNewPassword ? "Hide password" : "Show password"}
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm New Password</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pr-10"
                    disabled={otpSent}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Step 2: Request Code Button */}
              {!otpSent && (
                <Button 
                  className="gap-2 w-full" 
                  onClick={handleRequestOtp}
                  disabled={isSendingOtp || !newPassword || !confirmPassword}
                >
                  <Key className="h-4 w-4" />
                  {isSendingOtp ? "Sending Code..." : "Request Verification Code"}
                </Button>
              )}

              {/* Step 3: OTP Input (shown after code is sent) */}
              {otpSent && (
                <>
                  <Separator />
                  <div className="space-y-2">
                    <Label htmlFor="otpCode">Verification Code</Label>
                    <Input
                      id="otpCode"
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      placeholder="Enter 8-digit code from email"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                      className="text-center text-lg tracking-widest"
                    />
                    <p className="text-xs text-muted-foreground">
                      Check your email ({user?.email}) for the code
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Button 
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        setOtpSent(false);
                        setOtpCode("");
                      }}
                    >
                      Cancel
                    </Button>
                    <Button 
                      className="flex-1 gap-2" 
                      onClick={handleUpdatePassword}
                      disabled={isUpdatingPassword || otpCode.length < 8}
                    >
                      <Shield className="h-4 w-4" />
                      {isUpdatingPassword ? "Updating..." : "Update password"}
                    </Button>
                  </div>

                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="w-full text-muted-foreground"
                    onClick={handleRequestOtp}
                    disabled={isSendingOtp}
                  >
                    {isSendingOtp ? "Sending..." : "Resend code"}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

</> },
          business: { title: "Business", content: <>          {/* Business information */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                Business information
              </CardTitle>
              <CardDescription>
                Your business details used in documents and reports
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="businessName">Business name</Label>
                <Input
                  id="businessName"
                  value={appSettings.businessName}
                  onChange={(e) => updateSetting("businessName", e.target.value)}
                  placeholder="e.g., Acme Claw Machines LLC"
                  maxLength={100}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="businessPhone">Business Phone</Label>
                  <Input
                    id="businessPhone"
                    value={appSettings.businessPhone}
                    onChange={(e) => updateSetting("businessPhone", e.target.value)}
                    placeholder="(555) 123-4567"
                    maxLength={20}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="businessEmail">Business Email</Label>
                  <Input
                    id="businessEmail"
                    type="email"
                    value={appSettings.businessEmail}
                    onChange={(e) => updateSetting("businessEmail", e.target.value)}
                    placeholder="contact@business.com"
                    maxLength={100}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Referral Promo */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-primary" />
                Referral Promo
              </CardTitle>
              <CardDescription>
                Print a referral offer at the bottom of every commission summary PDF
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-lg bg-muted/30">
                <div className="space-y-0.5">
                  <Label htmlFor="promoEnabled">Include promo on commission PDFs</Label>
                  <p className="text-xs text-muted-foreground">
                    Turn your statements into a referral ask
                  </p>
                </div>
                <Switch
                  id="promoEnabled"
                  checked={appSettings.promoEnabled}
                  onCheckedChange={(v) => updateSetting("promoEnabled", v)}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="promoHeadline">Headline</Label>
                  <Input
                    id="promoHeadline"
                    value={appSettings.promoHeadline}
                    onChange={(e) => updateSetting("promoHeadline", e.target.value)}
                    placeholder="Refer a Business, Earn $50"
                    maxLength={80}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="promoBonusAmount">Bonus Amount ($)</Label>
                  <Input
                    id="promoBonusAmount"
                    type="number"
                    min="0"
                    value={appSettings.promoBonusAmount}
                    onChange={(e) => updateSetting("promoBonusAmount", Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="promoMessage">Message</Label>
                <Textarea
                  id="promoMessage"
                  value={appSettings.promoMessage}
                  onChange={(e) => updateSetting("promoMessage", e.target.value)}
                  rows={3}
                  maxLength={400}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="promoContact">Contact Line</Label>
                <Input
                  id="promoContact"
                  value={appSettings.promoContact}
                  onChange={(e) => updateSetting("promoContact", e.target.value)}
                  placeholder={appSettings.businessPhone || appSettings.businessEmail || "(555) 123-4567"}
                  maxLength={120}
                />
                <p className="text-xs text-muted-foreground">
                  Leave blank to use your business phone or email
                </p>
              </div>
            </CardContent>
          </Card>



</> },
          preferences: { title: "Preferences", content: <>          {/* Defaults, Display & Notifications - Consolidated */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-primary" />
                Defaults & Preferences
              </CardTitle>
              <CardDescription>
                Default values, display options, and notification settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Default Values Section */}
              <div className="space-y-4">
                <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Defaults</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Label htmlFor="defaultCommissionRate">Default Commission Rate (%)</Label>
                      <HelpTooltip content="Percentage paid to location owners from machine revenue. Applied automatically to new locations." />
                    </div>
                    <Input
                      id="defaultCommissionRate"
                      type="number"
                      min="0"
                      max="100"
                      value={appSettings.defaultCommissionRate}
                      onChange={(e) => updateSetting("defaultCommissionRate", Number(e.target.value))}
                    />
                    <p className="text-xs text-muted-foreground">Applied to new locations by default</p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Label htmlFor="lowStockThreshold">Low Stock Threshold</Label>
                      <HelpTooltip content="When an item's total on-hand quantity falls below this number, it appears in low-stock alerts and reports." />
                    </div>
                    <Input
                      id="lowStockThreshold"
                      type="number"
                      min="0"
                      value={appSettings.lowStockThreshold}
                      onChange={(e) => updateSetting("lowStockThreshold", Number(e.target.value))}
                    />
                    <p className="text-xs text-muted-foreground">Items below this count trigger low stock alerts</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="currency">Currency</Label>
                    <Select value={appSettings.currency} onValueChange={(v) => updateSetting("currency", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USD">USD ($)</SelectItem>
                        <SelectItem value="EUR">EUR (€)</SelectItem>
                        <SelectItem value="GBP">GBP (£)</SelectItem>
                        <SelectItem value="CAD">CAD ($)</SelectItem>
                        <SelectItem value="AUD">AUD ($)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dateFormat">Date Format</Label>
                    <Select value={appSettings.dateFormat} onValueChange={(v) => updateSetting("dateFormat", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MM/dd/yyyy">MM/DD/YYYY</SelectItem>
                        <SelectItem value="dd/MM/yyyy">DD/MM/YYYY</SelectItem>
                        <SelectItem value="yyyy-MM-dd">YYYY-MM-DD</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Display Preferences Section */}
              <div className="space-y-4">
                <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Display</h4>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="darkMode">Dark Mode</Label>
                    <p className="text-sm text-muted-foreground">Use dark theme for the interface</p>
                  </div>
                  <Switch id="darkMode" checked={appSettings.darkMode} onCheckedChange={handleToggleDarkMode} />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="compactView">Compact View</Label>
                    <p className="text-sm text-muted-foreground">Show more data with less spacing</p>
                  </div>
                  <Switch id="compactView" checked={appSettings.compactView} onCheckedChange={handleToggleCompactView} />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="autoBackup">Auto Backup</Label>
                    <p className="text-sm text-muted-foreground">Automatically backup data to the cloud</p>
                  </div>
                  <Switch id="autoBackup" checked={appSettings.autoBackup} onCheckedChange={handleToggleAutoBackup} />
                </div>
              </div>

              <Separator />

              {/* Notifications Section */}
              <div className="space-y-4">
                <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                  <Bell className="h-3.5 w-3.5" /> Notifications
                </h4>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="emailNotifications">Email Notifications</Label>
                    <p className="text-sm text-muted-foreground">Receive maintenance alerts and the daily reminder digest</p>
                  </div>
                  <Switch
                    id="emailNotifications"
                    checked={emailNotificationsEnabled}
                    onCheckedChange={handleToggleEmailNotifications}
                    disabled={isLoadingNotificationPref}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="leadFollowupReminders">Lead Follow-up Reminders</Label>
                    <p className="text-sm text-muted-foreground">Alert me about follow-up dates on open leads</p>
                  </div>
                  <Switch
                    id="leadFollowupReminders"
                    checked={reminderPrefs.leadFollowupEnabled}
                    onCheckedChange={(checked) => updateReminderPrefs({ leadFollowupEnabled: checked })}
                    disabled={!reminderPrefsLoaded}
                  />
                </div>

                {reminderPrefs.leadFollowupEnabled && (
                  <div className="flex items-center justify-between gap-4">
                    <Label htmlFor="leadFollowupDays" className="text-sm text-muted-foreground font-normal">
                      Remind me this many days before a follow-up
                    </Label>
                    <Input
                      id="leadFollowupDays"
                      type="number"
                      min={0}
                      max={30}
                      className="w-20 tabular-nums"
                      value={reminderPrefs.leadFollowupDaysBefore}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) =>
                        updateReminderPrefs({ leadFollowupDaysBefore: Math.max(0, parseInt(e.target.value) || 0) })
                      }
                    />
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="installReminders">Installation Reminders</Label>
                    <p className="text-sm text-muted-foreground">Alert me about target install dates and machines not yet marked installed</p>
                  </div>
                  <Switch
                    id="installReminders"
                    checked={reminderPrefs.installEnabled}
                    onCheckedChange={(checked) => updateReminderPrefs({ installEnabled: checked })}
                    disabled={!reminderPrefsLoaded}
                  />
                </div>

                {reminderPrefs.installEnabled && (
                  <div className="flex items-center justify-between gap-4">
                    <Label htmlFor="installDays" className="text-sm text-muted-foreground font-normal">
                      Remind me this many days before an install date
                    </Label>
                    <Input
                      id="installDays"
                      type="number"
                      min={0}
                      max={30}
                      className="w-20 tabular-nums"
                      value={reminderPrefs.installDaysBefore}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) =>
                        updateReminderPrefs({ installDaysBefore: Math.max(0, parseInt(e.target.value) || 0) })
                      }
                    />
                  </div>
                )}

              </div>
            </CardContent>
          </Card>

          {/* QR Code Branding */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <QrCode className="h-5 w-5 text-primary" />
                QR Code Branding
              </CardTitle>
              <CardDescription>
                Upload a logo to display in the center of all generated QR codes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-6 items-start">
                <div className="flex flex-col items-center gap-2">
                  <div className="p-3 bg-card rounded-xl border">
                    <QRCodeSVG
                      value="https://example.com/preview"
                      size={120}
                      level="H"
                      includeMargin
                      bgColor="#ffffff"
                      fgColor="#000000"
                      {...(qrLogoUrl ? { imageSettings: { src: qrLogoUrl, height: 24, width: 24, excavate: true } } : {})}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground">Preview</span>
                </div>
                <div className="flex-1 space-y-3">
                  {qrLogoUrl ? (
                    <div className="flex items-center gap-3">
                      <img src={qrLogoUrl} alt="Current QR logo" className="h-12 w-12 object-contain rounded border bg-card p-1" />
                      <div className="flex-1">
                        <p className="text-sm font-medium">Logo uploaded</p>
                        <p className="text-xs text-muted-foreground">Appears on all QR codes automatically</p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No logo uploaded. QR codes will display without a logo.</p>
                  )}
                  <div className="flex gap-2">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/svg+xml"
                      className="hidden"
                      onChange={(e) => { const file = e.target.files?.[0]; if (file) uploadLogo(file); e.target.value = ""; }}
                    />
                    <Button variant="outline" size="sm" className="gap-2" disabled={isUploadingLogo} onClick={() => logoInputRef.current?.click()}>
                      <Upload className="h-4 w-4" />
                      {isUploadingLogo ? "Uploading..." : qrLogoUrl ? "Replace Logo" : "Upload Logo"}
                    </Button>
                    {qrLogoUrl && (
                      <Button variant="ghost" size="sm" className="gap-2 text-destructive hover:text-destructive" disabled={isUploadingLogo} onClick={removeLogo}>
                        <Trash2 className="h-4 w-4" /> Remove
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">PNG, JPG, or SVG — max 2MB. Works best with a square image.</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Budget Management */}
          <BudgetManager />

          {/* Feedback - simplified row */}
          <div className="flex items-center justify-between rounded-lg border bg-card p-4">
            <div className="flex items-center gap-3">
              <MessageSquare className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-medium">Feedback and support</p>
                <p className="text-xs text-muted-foreground">Report bugs, request features, or share feedback</p>
              </div>
            </div>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => setFeedbackOpen(true)}>
              <MessageSquare className="h-4 w-4" /> Report an issue
            </Button>
          </div>

</> },
          vehicles: { title: "Vehicles", content: <VehicleManager /> },
          "machine-types": { title: "Machine types", content: <MachineTypeManager /> },
          integrations: { title: "Integrations", content: <NayaxSyncCard /> },
          subscription: { title: "Subscription", content: <SubscriptionManager /> },
          privacy: { title: "Privacy", content: <PrivacyDataSection /> },
        };
        const groups: { label: string; rows: { key: string; label: string; icon: React.ElementType; hint?: string | undefined; to?: string | undefined }[] }[] = [
          { label: "Account", rows: [
            { key: "account", label: "Account", icon: User, hint: "Profile and password" },
            { key: "subscription", label: "Subscription", icon: CreditCard },
          ] },
          { label: "Business", rows: [
            { key: "business", label: "Business", icon: Building2, hint: "Details and referral promo" },
            { key: "preferences", label: "Preferences", icon: SettingsIcon, hint: "Defaults, display, notifications" },
            { key: "vehicles", label: "Vehicles", icon: Car },
            { key: "warehouses", label: "Warehouses", icon: Warehouse, to: "/inventory?tab=warehouses" },
            { key: "machine-types", label: "Machine types", icon: Gamepad2 },
          ] },
          { label: "Connections", rows: [
            { key: "integrations", label: "Integrations", icon: Plug, hint: "Nayax" },
          ] },
          { label: "Privacy", rows: [
            { key: "privacy", label: "Privacy", icon: Shield, hint: "Data export and deletion" },
            { key: "feedback", label: "Feedback and support", icon: MessageSquare },
          ] },
        ];
        const current = sections[activeSection];
        const list = (
          <nav className="space-y-6" aria-label="Settings sections">
            {groups.map((g) => (
              <div key={g.label}>
                <p className="px-4 pb-1.5 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">{g.label}</p>
                <div className="rounded-xl border bg-card divide-y divide-border overflow-hidden">
                  {g.rows.map((r) => {
                    const Icon = r.icon;
                    const selected = r.key === activeSection;
                    return (
                      <button
                        key={r.key}
                        type="button"
                        onClick={() => {
                          if (r.to) navigate(r.to);
                          else if (r.key === "feedback") setFeedbackOpen(true);
                          else setActiveTab(r.key);
                        }}
                        className={cn("w-full flex items-center gap-3 px-4 min-h-[48px] text-left active:bg-muted/60 hover:bg-muted/40", selected && "lg:bg-muted/60")}
                      >
                        <Icon className="h-[18px] w-[18px] text-muted-foreground shrink-0" />
                        <span className="flex-1 min-w-0">
                          <span className="block text-[15px] truncate">{r.label}</span>
                          {r.hint && <span className="block text-[12px] text-muted-foreground truncate">{r.hint}</span>}
                        </span>
                        <ChevronRight className="h-4 w-4 text-muted-foreground/60 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        );
        return (
          <div className="lg:grid lg:grid-cols-[18rem_1fr] lg:gap-8">
            <div className={cn(current && "hidden lg:block")}>{list}</div>
            <div className={cn("min-w-0 space-y-6", !current && "hidden lg:block")}>
              {current ? (
                <>
                  <div className="flex items-center gap-1 lg:hidden -ml-2">
                    <Button variant="ghost" className="h-11 gap-1 px-2 text-primary" onClick={() => setActiveTab("home")}>
                      <ChevronLeft className="h-5 w-5" />Settings
                    </Button>
                  </div>
                  <h2 className="text-[22px] font-semibold">{current.title}</h2>
                  {current.content}
                </>
              ) : (
                <>
                  <h2 className="text-[22px] font-semibold">Account</h2>
                  {sections["account"]?.content}
                </>
              )}
            </div>
          </div>
        );
      })()}
      <FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} />
    </div>
  );
}
