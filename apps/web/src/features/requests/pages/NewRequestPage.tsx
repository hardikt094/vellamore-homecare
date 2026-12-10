import { Link, useNavigate } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Card, PageHeading } from '../../../components/ui';
import { useCreateRequest } from '../api';
import { RequestForm } from '../components/RequestForm';

export function NewRequestPage() {
  const navigate = useNavigate();
  const createRequest = useCreateRequest();

  return (
    <div className="space-y-6">
      <Link
        to="/requests"
        className="inline-flex items-center gap-1 rounded text-sm font-medium text-brand-700"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to my requests
      </Link>
      <div>
        <PageHeading>New request</PageHeading>
        <p className="mt-1 text-slate-600">
          Tell us what needs attention. Fields marked * are required.
        </p>
      </div>
      <Card className="p-5 sm:p-6">
        <RequestForm
          onCancel={() => navigate('/requests')}
          onSubmit={async (values) => {
            const request = await createRequest.mutateAsync(values);
            toast.success('Request submitted. We will keep you updated here.');
            navigate(`/requests/${request.id}`);
          }}
        />
      </Card>
    </div>
  );
}
