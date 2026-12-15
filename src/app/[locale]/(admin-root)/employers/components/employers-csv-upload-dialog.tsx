"use client";

import { useState, useRef } from "react";
import { Upload, X, Download, Loader2 } from "lucide-react";
import Papa, { ParseResult } from "papaparse";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBulkCreateEmployersMutation } from "@/store/api/employer/employerApi";
import type {
  BulkCreateEmployerResponse,
  BulkCreateEmployerRowError,
  CreateEmployerRequest,
} from "@/store/api/employer/types";
import { toast } from "sonner";
import { MAX_UPLOAD_FILE_SIZE_MB } from "@/lib/upload-limits";

const csvFieldToApiFieldMap = {
  CompanyName: "employer_name",
  MSIEmployerID: "msi_employer_id",
  BusinessDepartment: "business_department",
  BusinessLocation: "business_location",
  BranchCode: "branch_code",
  Address1: "address_1",
  Address2: "address_2",
  City: "city",
  County: "employer_county",
  Country: "country",
  Postcode: "postal_code",
  BusinessCategory: "business_category",
  NumberOfEmployees: "number_of_employees",
  Telephone: "telephone",
  Website: "website",
  KeyContactName: "key_contact_name",
  KeyContactNumber: "key_contact_number",
  Email: "email",
  BusinessDescription: "business_description",
  Comments: "comments",
  AssessmentDate: "assessment_date",
  AssessmentRenewalDate: "assessment_renewal_date",
  InsuranceRenewalDate: "insurance_renewal_date",
} as const;

const requiredCsvFields = [
  "CompanyName",
  "MSIEmployerID",
  "Address1",
  "Address2",
  "City",
  "County",
  "Country",
  "Postcode",
  "Email",
] as const;
const requiredCsvFieldSet = new Set<string>(requiredCsvFields);

const allCsvHeaders = Object.keys(csvFieldToApiFieldMap) as Array<
  keyof typeof csvFieldToApiFieldMap
>;

const normalizeCsvHeader = (header: string) =>
  header.replace(/\*+$/g, "").trim().replace(/\s+/g, "");

/** Convert common date formats to YYYY-MM-DD, or null when empty/invalid optional. */
const convertDateFormat = (dateString: string | undefined | null): string | null => {
  if (!dateString || typeof dateString !== "string") return null;
  const trimmed = dateString.trim();
  if (!trimmed) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  // DD-MM-YYYY or DD/MM/YYYY
  const parts = trimmed.split(/[-/]/);
  if (parts.length === 3) {
    const [day, month, year] = parts;
    if (year.length === 4) {
      return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    }
  }

  return trimmed;
};

const formatRowErrors = (rowErrors: BulkCreateEmployerRowError[]): string =>
  rowErrors
    .slice(0, 5)
    .map((e, idx) => {
      const row = (e.index != null ? e.index + 1 : idx + 1);
      const msg = e.error ?? e.message ?? "Failed";
      const email = e.email && e.email !== "unknown" ? ` (${e.email})` : "";
      return `Row ${row}${email}: ${msg}`;
    })
    .join(" | ");

const downloadSampleCSV = () => {
  const headers = allCsvHeaders.map((header) =>
    requiredCsvFieldSet.has(header) ? `${header}*` : header
  );

  const sampleData = [
    "ABC Company Ltd - Test",
    "MSI001",
    "IT Department",
    "London Office",
    "LON001",
    "123 Business Street",
    "Suite 100",
    "London",
    "Greater London",
    "United Kingdom",
    "SW1A 1AA",
    "IT and telecommunications services",
    "50-100",
    "+44 20 7123 4567",
    "https://www.abccompany.com",
    "John Smith",
    "+44 20 7123 4568",
    "contactTest@abccompany.com",
    "Leading technology solutions provider",
    "Regular client with good payment history",
    "01-01-2024",
    "01-01-2025",
    "01-01-2025",
  ];

  const csvContent = [headers, sampleData]
    .map((row) => row.map((field) => `"${field}"`).join(","))
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", "employer_sample.csv");
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

interface EmployersCsvUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  organisationId: number;
  centreId?: number;
}

export function EmployersCsvUploadDialog({
  open,
  onOpenChange,
  onSuccess,
  organisationId,
  centreId = 0,
}: EmployersCsvUploadDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<Omit<CreateEmployerRequest, "file">[]>([]);
  const [error, setError] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [bulkCreateEmployers, { isLoading }] = useBulkCreateEmployersMutation();

  const mapRowToEmployer = (
    row: Record<string, string>
  ): Omit<CreateEmployerRequest, "file"> => ({
    employer_name: (row.CompanyName ?? "").trim(),
    msi_employer_id: (row.MSIEmployerID ?? "").trim(),
    business_department: (row.BusinessDepartment ?? "").trim(),
    business_location: (row.BusinessLocation ?? "").trim(),
    branch_code: (row.BranchCode ?? "").trim(),
    address_1: (row.Address1 ?? "").trim(),
    address_2: (row.Address2 ?? "").trim(),
    city: (row.City ?? "").trim(),
    employer_county: (row.County ?? "").trim(),
    country: (row.Country ?? "").trim(),
    postal_code: (row.Postcode ?? "").trim(),
    business_category: (row.BusinessCategory ?? "").trim(),
    number_of_employees: (row.NumberOfEmployees ?? "").trim(),
    telephone: (row.Telephone ?? "").trim(),
    website: (row.Website ?? "").trim(),
    key_contact_name: (row.KeyContactName ?? "").trim(),
    key_contact_number: (row.KeyContactNumber ?? "").trim(),
    email: (row.Email ?? "").trim(),
    business_description: (row.BusinessDescription ?? "").trim(),
    comments: (row.Comments ?? "").trim(),
    assessment_date: convertDateFormat(row.AssessmentDate),
    assessment_renewal_date: convertDateFormat(row.AssessmentRenewalDate),
    insurance_renewal_date: convertDateFormat(row.InsuranceRenewalDate),
    organisation_id: organisationId,
    centre_id: centreId,
  });

  const parseCSV = (csvFile: File) => {
    if (!centreId || centreId <= 0) {
      setError("A valid centre must be selected before CSV upload.");
      setParsedData([]);
      return;
    }

    Papa.parse(csvFile, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => normalizeCsvHeader(header),
      complete: (results: ParseResult<Record<string, string>>) => {
        const rows = results.data as Record<string, string>[];

        if (!rows.length) {
          setError("CSV file must contain at least a header row and one data row");
          setParsedData([]);
          return;
        }

        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          const invalidField = requiredCsvFields.find(
            (field) => !row[field] || row[field].toString().trim() === ""
          );
          if (invalidField) {
            setError(
              `Row ${i + 1}: Missing required field "${invalidField}". Required columns are ${requiredCsvFields.join(", ")}.`
            );
            setParsedData([]);
            return;
          }
        }

        setError("");
        setParsedData(rows.map(mapRowToEmployer));
      },
      error: (parseError: Error) => {
        setError(`Failed to parse CSV: ${parseError.message}`);
        setParsedData([]);
      },
    });
  };

  const handleFileChange = (selectedFile: File | null) => {
    if (!selectedFile) {
      setFile(null);
      setParsedData([]);
      setError("");
      return;
    }

    if (!selectedFile.name.toLowerCase().endsWith(".csv")) {
      setError("Please upload a CSV file");
      return;
    }

    setFile(selectedFile);
    parseCSV(selectedFile);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      handleFileChange(droppedFile);
    }
  };

  const resetState = () => {
    setFile(null);
    setParsedData([]);
    setError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleUpload = async () => {
    if (!centreId || centreId <= 0) {
      setError("A valid centre must be selected before CSV upload.");
      return;
    }

    if (!file || parsedData.length === 0) {
      setError("No valid data found. Please upload a proper CSV file.");
      return;
    }

    try {
      const response = await bulkCreateEmployers({ employers: parsedData }).unwrap();
      const backend = response as BulkCreateEmployerResponse;
      const backendMessage = backend?.message;
      const rowErrors: BulkCreateEmployerRowError[] = backend?.data?.errors ?? [];
      const successCount =
        backend?.data?.successful ?? backend?.data?.created ?? 0;

      if (!backend?.status && successCount === 0) {
        const detail =
          rowErrors.length > 0
            ? `${backendMessage ?? "Upload failed"}. ${rowErrors.length} failed. ${formatRowErrors(rowErrors)}`
            : backendMessage ?? "Upload failed";
        setError(detail);
        toast.error(detail);
        return;
      }

      if (rowErrors.length > 0) {
        toast.warning(
          `${backendMessage ?? "Upload finished"}. ${successCount} created, ${rowErrors.length} failed. ${formatRowErrors(rowErrors)}`
        );
      } else {
        toast.success(
          backendMessage ?? `Successfully uploaded ${successCount || parsedData.length} employers.`
        );
      }

      onSuccess();
      onOpenChange(false);
      resetState();
    } catch (err: unknown) {
      type RtqUnwrapError = {
        data?: BulkCreateEmployerResponse & {
          errors?: BulkCreateEmployerRowError[];
        };
        error?: string;
        message?: string;
      };

      const rtqError = err as RtqUnwrapError;
      const errData = rtqError?.data;
      const errorMessage =
        errData?.message ||
        rtqError?.error ||
        rtqError?.message ||
        "File upload failed";
      const rowErrors: BulkCreateEmployerRowError[] =
        errData?.data?.errors ?? errData?.errors ?? [];

      if (rowErrors.length > 0) {
        const detail = formatRowErrors(rowErrors);
        setError(`${errorMessage}. ${rowErrors.length} failed. ${detail}`);
        toast.error(`${errorMessage}. ${rowErrors.length} failed. ${detail}`);
        return;
      }

      setError(errorMessage);
      toast.error(errorMessage);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Upload Employer CSV</DialogTitle>
          <DialogDescription>
            Upload employer data in bulk using CSV format
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="border border-primary rounded-xl p-6 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-start gap-4 flex-1">
                <div className="bg-white/20 p-3 rounded-lg">
                  <Download className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-lg mb-2">
                    Need a sample CSV?
                  </h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    Download our template with all required fields and sample data to
                    ensure proper formatting
                  </p>
                </div>
              </div>
              <Button
                onClick={downloadSampleCSV}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <Download className="mr-2 h-4 w-4" />
                Download Sample CSV
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Upload CSV File</Label>
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-10 text-center transition-all cursor-pointer ${
                isDragging
                  ? "border-primary bg-primary"
                  : "border-border hover:border-primary"
              }`}
              onClick={() => fileInputRef.current?.click()}
            >
              <Input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  const selectedFile = e.target.files?.[0];
                  if (selectedFile) {
                    handleFileChange(selectedFile);
                  }
                }}
                className="hidden"
              />
              <div className="flex justify-center mb-6">
                <div className="bg-muted p-4 rounded-full">
                  <Upload className="w-8 h-8 text-muted-foreground" />
                </div>
              </div>
              {file ? (
                <div className="space-y-3">
                  <div className="bg-accent p-4 rounded-lg border border-accent">
                    <p className="text-lg font-semibold text-white">{file.name}</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold text-foreground">
                    Drag and drop your CSV file here or{" "}
                    <span className="text-primary font-bold">Browse</span>
                  </h3>
                  <p className="text-muted-foreground text-base">
                    Max {MAX_UPLOAD_FILE_SIZE_MB}MB files are allowed
                  </p>
                </div>
              )}
            </div>
          </div>

          {error && (
            <div className="bg-destructive/10 border border-destructive rounded-xl p-5">
              <div className="flex items-start gap-3">
                <div className="bg-destructive/20 p-2 rounded-lg shrink-0">
                  <X className="w-5 h-5 text-destructive" />
                </div>
                <p className="text-destructive text-sm font-medium break-words">
                  {error}
                </p>
              </div>
            </div>
          )}

          {file && parsedData.length > 0 && (
            <div className="border border-accent rounded-xl p-5">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2 rounded-lg">
                  <Download className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <p className="text-accent text-sm font-medium">
                    <span className="font-bold text-lg">{parsedData.length}</span>{" "}
                    employers found and ready to upload
                  </p>
                  <p className="text-accent/80 text-xs mt-1">
                    All required fields are properly formatted
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              onOpenChange(false);
              resetState();
            }}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleUpload}
            disabled={!file || parsedData.length === 0 || isLoading}
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Upload Employers
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
