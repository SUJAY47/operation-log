"use client"
import React, { useState } from 'react';
import Head from 'next/head';

export default function Home() {
  const [inputs, setInputs] = useState({
    maxSkidNumber: 1,
    gdno: '',
    ctno: '',
    date: '',
    name: '',
    color: 'b' // default color
  });

  const [generatedLabels, setGeneratedLabels] = useState([]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setInputs(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const generateLabels = () => {
    const labels = [];
    const maxNumber = parseInt(inputs.maxSkidNumber, 10) || 1;

    for (let i = 1; i <= maxNumber; i++) {
      labels.push({
        ...inputs,
        number: i
      });
    }

    setGeneratedLabels(labels);
  };

  const handlePrint = () => {
    window.print();
  };

  const SkidLabel = ({ number, gdno, ctno, date, name, color }) => (
    <div className="maincontainer">
      <div className="labelcontainer">
        <div className="skidlabel">
          <h1>Skid Label</h1>
        </div>
        <div className="ctp">
          <table className="tableone">
            <tbody>
              <tr>
                <td></td>
                <td></td>
                <td>Skid No.</td>
                <td key={number}>{number}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'center' }}>
                  ERP#
                  <br />
                  GD Number
                </td>
                {color === 'b' ? (
                  <td style={{ fontSize: '20px', fontFamily: 'serif' }}>GD{gdno}</td>
                ) : color === 'bl' ? (
                  <td style={{ color: 'blue', fontSize: '20px', fontFamily: 'serif' }}>GD{gdno}</td>
                ) : color === 'r' ? (
                  <td style={{ color: 'red', fontSize: '20px', fontFamily: 'serif' }}>GD{gdno}</td>
                ) : color === 'y' ? (
                  <td style={{ color: 'orange', fontSize: '20px', fontFamily: 'serif' }}>GD{gdno}</td>
                ) : (
                  <td style={{ fontSize: '20px', fontFamily: 'serif' }}>GD{gdno}</td>
                )}
                <td>CT Number</td>
                <td style={{ fontFamily: 'serif' }}>CT{ctno}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="ctp2">
          <table className="tabletwo">
            <tbody>
              <tr>
                <td>Die-cutting qty</td>
                <td></td>
                <td>Date</td>
                <td>{date}</td>
                <td>Operator name</td>
                <td>{name}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="windownote">
          If item required windowing, must fill up below
        </div>
        <div className="ctp3">
          <table className="tablethree">
            <tbody>
              <tr>
                <td>Windowing qty</td>
                <td></td>
                <td>Date</td>
                <td></td>
                <td>Operator name</td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="footerone">
          <div>
            Revision #01
            <br />Effective date: 8 March, 2023
            <br />Supersedas: 10 January, 2022
          </div>
          <div>
            Prepared by: QA
            <br />Document: RE-60.1
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div>
      <Head>
        <title>Skid Label Printing System</title>
        <meta name="description" content="Generate and print skid labels" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="container">
        <h2>Skid Label Generator</h2>
        <div className="form-group">
          <label htmlFor="maxSkidNumber">Number of Skids:</label>
          <input
            type="number"
            id="maxSkidNumber"
            name="maxSkidNumber"
            value={inputs.maxSkidNumber}
            onChange={handleChange}
            min="1"
          />
        </div>

        <div className="form-group">
          <label htmlFor="gdno">GD Number:</label>
          <input
            type="text"
            id="gdno"
            name="gdno"
            value={inputs.gdno}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label htmlFor="ctno">CT Number:</label>
          <input
            type="text"
            id="ctno"
            name="ctno"
            value={inputs.ctno}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label htmlFor="date">Date:</label>
          <input
            type="date"
            id="date"
            name="date"
            value={inputs.date}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label htmlFor="name">Operator Name:</label>
          <input
            type="text"
            id="name"
            name="name"
            value={inputs.name}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label htmlFor="color">GD Number Color:</label>
          <select
            id="color"
            name="color"
            value={inputs.color}
            onChange={handleChange}
            className="selecttag"
          >
            <option value="b">Black</option>
            <option value="bl">Blue</option>
            <option value="r">Red</option>
            <option value="y">Yellow/Orange</option>
          </select>
        </div>

        <div className="form-group">
          <button className="viewlabelbutton" onClick={generateLabels}>
            Generate Labels
          </button>
          {generatedLabels.length > 0 && (
            <button
              className="viewlabelbutton"
              onClick={handlePrint}
              style={{ marginLeft: '10px' }}
            >
              Print Labels
            </button>
          )}
        </div>
      </div>

      <div className="print-section">
        {generatedLabels.map((label, index) => (
          <SkidLabel
            key={index}
            number={label.number}
            gdno={label.gdno}
            ctno={label.ctno}
            date={label.date}
            name={label.name}
            color={label.color}
          />
        ))}
      </div>

      <style jsx global>{`
        /* Global styles */
        @media print {
          .container, .viewlabelbutton {
            display: none;
          }
          body {
            background-color: white;
          }
        }

        /* Custom CSS */
        .selecttag {
          padding: 10px;
          font-size: 16px;
          border: 1px solid #3498db;
          border-radius: 5px;
          background-color: #fff;
          color: #333;
          appearance: none;
        }

        .selecttag:focus {
          outline: none;
          border-color: #5f5652;
          box-shadow: 0 0 5px rgba(93, 98, 102, 0.5);
        }

        .selecttag:hover {
          border-color: #2e3336;
        }

        .selecttag::after {
          content: '\\25BC';
          position: absolute;
          top: 50%;
          right: 10px;
          transform: translateY(-50%);
          pointer-events: none;
          color: #c2b1b1;
        }

        .viewlabelbutton {
          display: inline-block;
          padding: 10px 20px;
          font-size: 16px;
          text-align: center;
          text-decoration: none;
          border: 2px solid #3498db;
          color: #3498db;
          border-radius: 5px;
          transition: background-color 0.3s, color 0.3s;
        }

        .viewlabelbutton:hover {
          background-color: #3498db;
          color: #fff;
        }

        .container {
          max-width: 600px;
          margin: 0 auto;
          margin-top: 50px;
          padding: 20px;
          background-color: #ffffff;
          box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
          border-radius: 5px;
        }

        .form-group {
          margin-bottom: 20px;
        }

        label {
          display: block;
          margin-bottom: 5px;
          font-weight: bold;
        }

        input[type="text"], input[type="email"], input[type="number"], input[type="password"], input[type="date"] {
          width: 100%;
          padding: 10px;
          border: 1px solid #ccc;
          border-radius: 3px;
          font-size: 16px;
        }

        input[type="submit"] {
          background-color: #007BFF;
          color: #ffffff;
          padding: 10px 20px;
          border: none;
          border-radius: 3px;
          font-size: 16px;
          cursor: pointer;
        }

        input[type="submit"]:hover {
          background-color: #0056b3;
        }

        .maincontainer {
          /* page-break-after: always; */
        }

        .messagebox {
          min-height: 70px;
          margin-top: 350px;
          text-align: center;
          font-family: 'gergia,serif';
          font-weight: lighter;
          font-size: 30px;
        }

        .labelcontainer {
          margin-top: 50px;
          background-color: white;
          page-break-after: always;
        }

        .skidlabel {
          text-align: center;
          margin-bottom: 50px;
        }

        .skidlabel h1 {
          font-family: 'gergia,serif';
          font-weight: lighter;
          font-size: 60px;
        }

        .ctp {
          margin-left: 30px;
          margin-right: 30px;
          font-family: Georgia, 'Times New Roman', Times, serif;
        }

        .ctp2 {
          margin-top: 40px;
          margin-left: 30px;
          margin-right: 30px;
          font-family: Georgia, 'Times New Roman', Times, serif;
        }

        .ctp3 {
          margin-top: 20px;
          margin-left: 30px;
          margin-right: 30px;
          padding-bottom: 50px;
          font-family: Georgia, 'Times New Roman', Times, serif;
        }

        table {
          border-collapse: collapse;
          width: 100%;
          font-size: 15px;
        }

        th, td {
          border: 1.5px solid black;
          padding: 8px;
          text-align: left;
        }

        /* Style to make the first cell transparent */
        .tableone tr:first-child td:first-child {
          border: 0px;
        }

        .tableone tr:first-child td:nth-child(2) {
          border: 0px;
        }

        .tableone tr:first-child td:nth-child(3) {
          width: 80px;
          height: 30px;
        }

        .tableone tr:nth-child(2) td:first-child {
          width: 80px;
          height: 30px;
        }

        .tableone tr:nth-child(2) td:nth-child(2) {
          width: 200px;
        }

        .tableone tr:nth-child(2) td:nth-child(3) {
          width: 80px;
          height: 30px;
        }

        .tableone tr:nth-child(2) td:nth-child(4) {
          width: 200px;
        }

        .tabletwo tr td {
          height: 30px;
          font-size: 12px;
        }

        .tablethree tr td {
          height: 30px;
          font-size: 12px;
        }

        .tabletwo tr:first-child td:first-child {
          width: 85px;
        }

        .tabletwo tr:first-child td:nth-child(2) {
          width: 130px;
        }

        .tabletwo tr:first-child td:nth-child(3) {
          width: 40px;
        }

        .tabletwo tr:first-child td:nth-child(4) {
          width: 80px;
        }

        .tabletwo tr:first-child td:nth-child(5) {
          width: 100px;
        }

        .windownote {
          font-family: 'Courier New', Courier, monospace;
          margin-top: 20px;
          margin-left: 30px;
          margin-right: 30px;
        }

        .tablethree tr:first-child td:first-child {
          width: 85px;
        }

        .tablethree tr:first-child td:nth-child(2) {
          width: 130px;
        }

        .tablethree tr:first-child td:nth-child(3) {
          width: 40px;
        }

        .tablethree tr:first-child td:nth-child(4) {
          width: 80px;
        }

        .tablethree tr:first-child td:nth-child(5) {
          width: 100px;
        }

        .footerone {
          font-size: 9px;
          display: flex;
          justify-content: space-between;
          margin-left: 30px;
          margin-right: 30px;
        }
      `}</style>
    </div>
  );
}