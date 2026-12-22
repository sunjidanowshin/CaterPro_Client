"use client";

import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatDateTime } from "@/lib/format";

function getRequestStatus(request) {
  const status = String(request?.status || "open").toLowerCase();
  return status === "pending" ? "open" : status;
}

function getApplicantName(request) {
  return (
    request?.userName ||
    request?.name ||
    request?.applicantName ||
    "Applicant"
  );
}

function getApplicantEmail(request) {
  return (
    request?.userEmail ||
    request?.email ||
    request?.applicantEmail ||
    "No email provided"
  );
}

function DetailItem({ icon, label, children, className = "" }) {
  return (
    <div className={`rounded-box border border-base-300 bg-base-100 p-3 ${className}`}>
      <dt className="flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-wide text-base-content/50">
        <Icon name={icon} className="h-3.5 w-3.5 text-secondary" />
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm font-medium text-base-content">
        {children}
      </dd>
    </div>
  );
}

export default function PartnerRequestModal({ request, onClose }) {
  if (!request) {
    return null;
  }

  const status = getRequestStatus(request);
  const submittedAt =
    request.createdAt || request.submittedAt || request.date || request.updatedAt;
  const reviewedAt = request.reviewedAt;

  return (
    <Modal
      open
      onClose={onClose}
      title={request.businessName || "Partner request details"}
      description={`Application from ${getApplicantName(request)}`}
      size="md"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-box bg-base-200/60 p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary/20 text-primary">
              <Icon name="briefcase" className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-base-content/50">
                Partner application
              </p>
              <p className="font-medium text-base-content">
                {request.businessName || "Untitled business"}
              </p>
            </div>
          </div>
          <StatusBadge status={status} />
        </div>

        <dl className="grid gap-3 sm:grid-cols-2">
          <DetailItem icon="briefcase" label="Business name">
            {request.businessName || "Not provided"}
          </DetailItem>
          <DetailItem icon="user" label="Applicant name">
            {getApplicantName(request)}
          </DetailItem>
          <DetailItem icon="mail" label="Email">
            <span className="break-all">{getApplicantEmail(request)}</span>
          </DetailItem>
          <DetailItem icon="phone" label="Phone">
            {request.phone || "Not provided"}
          </DetailItem>
          <DetailItem icon="calendar" label="Submitted">
            {formatDateTime(submittedAt)}
          </DetailItem>
          <DetailItem icon="flag" label="Status">
            {status === "open" ? "Open" : status === "approved" ? "Approved" : "Rejected"}
          </DetailItem>
          <DetailItem icon="mapPin" label="Address" className="sm:col-span-2">
            <span className="whitespace-pre-line">{request.address || "Not provided"}</span>
          </DetailItem>
          <DetailItem icon="message" label="Message" className="sm:col-span-2">
            <span className="whitespace-pre-line font-normal leading-relaxed text-base-content/75">
              {request.message || "No message was included."}
            </span>
          </DetailItem>
          {reviewedAt ? (
            <DetailItem icon="clock" label="Reviewed" className="sm:col-span-2">
              {formatDateTime(reviewedAt)}
            </DetailItem>
          ) : null}
        </dl>
      </div>
    </Modal>
  );
}
