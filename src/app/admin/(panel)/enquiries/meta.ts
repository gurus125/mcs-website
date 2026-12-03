export const TYPE_LABEL = { COURSE: 'Course enquiry', JOB: 'Job application', REGISTRATION: 'Ship registration', GENERAL: 'General' } as const;
export const STATUS_TONE = { NEW: 'amber', CONTACTED: 'blue', CLOSED: 'grey' } as const;
export const DETAIL_LABEL: Record<string, string> = {
  course: 'Course', institute: 'Institute', city: 'Preferred city', month: 'Preferred month', budget: 'Budget', position: 'Applying for',
  certificates: 'Certificates', rank: 'Rank', topic: 'Topic', experience: 'Experience', service: 'Service needed', vesselName: 'Vessel name', vesselType: 'Vessel type',
  tonnage: 'Gross tonnage', flag: 'Current / desired flag', port: 'Port of registry',
};
