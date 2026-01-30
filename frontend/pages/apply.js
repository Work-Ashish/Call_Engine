import Head from 'next/head';
import ApplicationForm from '../components/ApplicationForm';

export default function ApplyPage() {
    return (
        <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
            <Head>
                <title>Apply for Position</title>
            </Head>

            <div className="w-full max-w-lg">
                <h1 className="text-3xl font-bold text-center mb-8 text-gray-800">Careers</h1>
                <ApplicationForm />
            </div>
        </div>
    );
}
