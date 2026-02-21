import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";

interface PatientInfoFormProps {
  values: {
    name: string;
    age: string;
    gender: string;
    phone: string;
  };
  onChange: (field: string, value: string) => void;
}

export function PatientInfoForm({ values, onChange }: PatientInfoFormProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField label="Full Name" htmlFor="name">
        <Input
          id="name"
          placeholder="Patient's full name"
          value={values.name}
          onChange={(e) => onChange("name", e.target.value)}
        />
      </FormField>
      <FormField label="Age" htmlFor="age">
        <Input
          id="age"
          type="number"
          placeholder="Age in years"
          value={values.age}
          onChange={(e) => onChange("age", e.target.value)}
        />
      </FormField>
      <FormField label="Gender" htmlFor="gender">
        <select
          id="gender"
          value={values.gender}
          onChange={(e) => onChange("gender", e.target.value)}
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <option value="">Select gender</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </select>
      </FormField>
      <FormField label="Phone" htmlFor="phone">
        <Input
          id="phone"
          placeholder="+91 XXXXX XXXXX"
          value={values.phone}
          onChange={(e) => onChange("phone", e.target.value)}
        />
      </FormField>
    </div>
  );
}
