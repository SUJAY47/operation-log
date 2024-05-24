'use client'

import { usePathname } from 'next/navigation';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { getStorage, ref, uploadBytes } from 'firebase/storage';
import { storage } from '../../../../firebase';
import { useEffect } from 'react';
import { useSearchParams,useRouter } from 'next/navigation';

export default function DisplayPage() {
    const searchPharams = useSearchParams()

  const handleGeneratePDF = async () => {
    const input = document.getElementById('pdfContent');
    html2canvas(input).then((canvas) => {
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF();
      pdf.addImage(imgData, 'PNG', 0, 0);
      const pdfBlob = pdf.output('blob');

      const storageRef = ref(storage,'myGeneratedPDF.pdf');
      uploadBytes(storageRef, pdfBlob).then((snapshot) => {
        console.log('Uploaded a blob or file!');
      });
    });
  };

  return (
    <div id="pdfContent">
      <h1>Data Received</h1>
      <div>
        <p>{searchPharams}</p>
      </div>
      <button onClick={handleGeneratePDF}>Generate PDF and Upload</button>
    </div>
  );
}
