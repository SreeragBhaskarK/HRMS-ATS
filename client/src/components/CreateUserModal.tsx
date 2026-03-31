import { useState } from "react";
import { trpc } from "@/lib/trpc";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";

interface CreateUserModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function CreateUserModal({
  open,
  onOpenChange,
  onSuccess,
}: CreateUserModalProps) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "staff",
    department: "",
    managerId: "",
    teamLeadId: "",
    inTraining: false,
    trainingProgram: "",
    trainingStartDate: "",
    trainingEndDate: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Fetch users for manager/team lead dropdowns
  const { data: usersData } = trpc.users.list.useQuery(
    { limit: 1000, offset: 0 },
    { enabled: open }
  );

  const createUserMutation = trpc.users.create.useMutation({
    onSuccess: () => {
      toast.success("User created successfully");
      setFormData({
        name: "",
        email: "",
        role: "staff",
        department: "",
        managerId: "",
        teamLeadId: "",
        inTraining: false,
        trainingProgram: "",
        trainingStartDate: "",
        trainingEndDate: "",
      });
      setErrors({});
      onOpenChange(false);
      onSuccess?.();
    },
    onError: error => {
      toast.error(error.message || "Failed to create user");
      setErrors({ submit: error.message || "Failed to create user" });
    },
  });

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
    }
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Invalid email format";
    }
    if (!formData.role) {
      newErrors.role = "Role is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validateForm()) return;

    createUserMutation.mutate({
      name: formData.name,
      email: formData.email,
      role: formData.role,
      department: formData.department || undefined,
      managerId: formData.managerId ? parseInt(formData.managerId) : undefined,
      teamLeadId: formData.teamLeadId
        ? parseInt(formData.teamLeadId)
        : undefined,
      inTraining: formData.inTraining,
      trainingProgram: formData.inTraining
        ? formData.trainingProgram
        : undefined,
      trainingStartDate: formData.inTraining
        ? formData.trainingStartDate
        : undefined,
      trainingEndDate: formData.inTraining
        ? formData.trainingEndDate
        : undefined,
    });
  };

  const users = usersData?.data || [];
  const managers = users.filter(u => ["admin", "manager"].includes(u.role));
  const teamLeads = users.filter(u =>
    ["team_lead", "manager"].includes(u.role)
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New User</DialogTitle>
          <DialogDescription>
            Add a new user to the system with their role and assignment details
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Basic Information</h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={e =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="John Doe"
                  className={errors.name ? "border-red-500" : ""}
                />
                {errors.name && (
                  <p className="text-red-500 text-sm mt-1">{errors.name}</p>
                )}
              </div>

              <div>
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={e =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="john@company.com"
                  className={errors.email ? "border-red-500" : ""}
                />
                {errors.email && (
                  <p className="text-red-500 text-sm mt-1">{errors.email}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="role">Role *</Label>
                <Select
                  value={formData.role}
                  onValueChange={value =>
                    setFormData({ ...formData, role: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="manager">Manager</SelectItem>
                    <SelectItem value="team_lead">Team Lead</SelectItem>
                    <SelectItem value="trainer">Trainer</SelectItem>
                    <SelectItem value="staff">Staff</SelectItem>
                    <SelectItem value="agent">Agent</SelectItem>
                  </SelectContent>
                </Select>
                {errors.role && (
                  <p className="text-red-500 text-sm mt-1">{errors.role}</p>
                )}
              </div>

              <div>
                <Label htmlFor="department">Department</Label>
                <Input
                  id="department"
                  value={formData.department}
                  onChange={e =>
                    setFormData({ ...formData, department: e.target.value })
                  }
                  placeholder="Sales, Support, etc."
                />
              </div>
            </div>
          </div>

          {/* Hierarchy */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Hierarchy</h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="manager">Manager</Label>
                <Select
                  value={formData.managerId}
                  onValueChange={value =>
                    setFormData({ ...formData, managerId: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select manager" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {managers.map(user => (
                      <SelectItem key={user.id} value={user.id.toString()}>
                        {user.name} ({user.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="teamLead">Team Lead</Label>
                <Select
                  value={formData.teamLeadId}
                  onValueChange={value =>
                    setFormData({ ...formData, teamLeadId: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select team lead" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {teamLeads.map(user => (
                      <SelectItem key={user.id} value={user.id.toString()}>
                        {user.name} ({user.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Training */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Checkbox
                id="inTraining"
                checked={formData.inTraining}
                onCheckedChange={checked =>
                  setFormData({ ...formData, inTraining: checked as boolean })
                }
              />
              <Label htmlFor="inTraining" className="font-semibold text-sm">
                User is in training
              </Label>
            </div>

            {formData.inTraining && (
              <div className="grid grid-cols-3 gap-4 pl-6 border-l-2 border-blue-200">
                <div>
                  <Label htmlFor="program">Training Program</Label>
                  <Input
                    id="program"
                    value={formData.trainingProgram}
                    onChange={e =>
                      setFormData({
                        ...formData,
                        trainingProgram: e.target.value,
                      })
                    }
                    placeholder="e.g., Onboarding"
                  />
                </div>

                <div>
                  <Label htmlFor="startDate">Start Date</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={formData.trainingStartDate}
                    onChange={e =>
                      setFormData({
                        ...formData,
                        trainingStartDate: e.target.value,
                      })
                    }
                  />
                </div>

                <div>
                  <Label htmlFor="endDate">Expected End Date</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={formData.trainingEndDate}
                    onChange={e =>
                      setFormData({
                        ...formData,
                        trainingEndDate: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
            )}
          </div>

          {errors.submit && (
            <div className="bg-red-50 border border-red-200 rounded p-3">
              <p className="text-red-700 text-sm">{errors.submit}</p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={createUserMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={createUserMutation.isPending}
          >
            {createUserMutation.isPending ? "Creating..." : "Create User"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
