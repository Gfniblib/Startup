import React, { useEffect, useState } from 'react';
import './leaderboard.css';
import { Card, Col, Row, Table } from 'react-bootstrap';

export function Leaderboard() {
  const [scores, setScores] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let isMounted = true;

    async function loadScores() {
      try {
        const response = await fetch('/api/scores', { credentials: 'same-origin' });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.msg || 'Unable to load high scores.');
        }
        if (isMounted) {
          setScores(data);
          setError('');
        }
      } catch (loadError) {
        if (isMounted) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load high scores.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadScores();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div>
      <Row className="gy-3 gx-lg-3 gy-lg-3 leaderboard-layout">
        <Col xs={12}>
          <Card as="section" className="content-section">
            <h2>Heroes of Legend</h2>
            {isLoading && <p role="status">Loading high scores...</p>}
            {error && <p role="alert">{error}</p>}
            <Table striped hover responsive className="align-middle mb-0">
                <thead>
                  <tr>
                    <th scope="col">Rank</th>
                    <th scope="col">Hero</th>
                    <th scope="col">Class</th>
                    <th scope="col">Renown</th>
                  </tr>
                </thead>
                <tbody>
                  {scores.map((entry, index) => (
                    <tr key={`${entry.hero}-${index}`}>
                      <td>{index + 1}</td>
                      <td>{entry.hero}</td>
                      <td>{entry.heroClass}</td>
                      <td>{entry.score.toLocaleString()}</td>
                    </tr>
                  ))}
                  {!isLoading && !error && scores.length === 0 && (
                    <tr>
                      <td colSpan="4">No scores yet.</td>
                    </tr>
                  )}
                </tbody>
            </Table>
          </Card>
        </Col>

      </Row>
    </div>
  );
}