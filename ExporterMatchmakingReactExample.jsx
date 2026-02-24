// =============================================================================
// EXPORTER MATCHMAKING - REACT INTEGRATION EXAMPLE
// =============================================================================

import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

// =============================================================================
// 1. EXPORTER SELECTION COMPONENT
// =============================================================================

const ExporterSelector = ({ onSelectExporter }) => {
    const [exporters, setExporters] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchExporters();
    }, []);

    const fetchExporters = async () => {
        try {
            const response = await axios.get(`${API_BASE}/exporters`);
            setExporters(response.data.exporters);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching exporters:', error);
            setLoading(false);
        }
    };

    if (loading) return <div>Loading exporters...</div>;

    return (
        <div className="exporter-selector">
            <h2>Select Your Profile</h2>
            <div className="exporter-grid">
                {exporters.map(exporter => (
                    <div 
                        key={exporter.exporter_id}
                        className="exporter-card"
                        onClick={() => onSelectExporter(exporter.exporter_id)}
                    >
                        <h3>{exporter.company_name}</h3>
                        <p><strong>Industry:</strong> {exporter.industry}</p>
                        <p><strong>Country:</strong> {exporter.country}</p>
                        <p><strong>Capacity:</strong> {exporter.export_capacity_tons} tons</p>
                        <span className={`risk-badge ${exporter.risk_tolerance_level}`}>
                            {exporter.risk_tolerance_level} risk
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
};


// =============================================================================
// 2. PERSONALIZED MATCHES COMPONENT
// =============================================================================

const PersonalizedMatches = ({ exporterId }) => {
    const [matches, setMatches] = useState([]);
    const [exporterProfile, setExporterProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedBuyer, setSelectedBuyer] = useState(null);
    const [explanation, setExplanation] = useState(null);

    useEffect(() => {
        if (exporterId) {
            fetchMatches();
        }
    }, [exporterId]);

    const fetchMatches = async () => {
        setLoading(true);
        try {
            const response = await axios.post(
                `${API_BASE}/exporters/${exporterId}/matches?top_n=50`
            );
            
            setMatches(response.data.matches);
            setExporterProfile(response.data.exporter_profile);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching matches:', error);
            setLoading(false);
        }
    };

    const fetchExplanation = async (buyerId) => {
        try {
            const response = await axios.get(
                `${API_BASE}/exporters/${exporterId}/matches/${buyerId}/explain`
            );
            setExplanation(response.data);
            setSelectedBuyer(buyerId);
        } catch (error) {
            console.error('Error fetching explanation:', error);
        }
    };

    if (loading) return <div>Generating personalized matches...</div>;

    return (
        <div className="personalized-matches">
            {/* Exporter Profile Header */}
            <div className="profile-header">
                <h2>Your Personalized Matches</h2>
                {exporterProfile && (
                    <div className="profile-summary">
                        <span>Industry: {exporterProfile.industry}</span>
                        <span>Capacity: {exporterProfile.capacity_tons} tons</span>
                        <span>Risk Tolerance: {exporterProfile.risk_tolerance}</span>
                        <span>
                            Preferred Regions: {exporterProfile.preferred_regions.join(', ')}
                        </span>
                    </div>
                )}
            </div>

            {/* Matches List */}
            <div className="matches-list">
                {matches.map((match, index) => (
                    <div 
                        key={match.buyer_id}
                        className="match-card"
                        onClick={() => fetchExplanation(match.buyer_id)}
                    >
                        <div className="match-rank">#{index + 1}</div>
                        
                        <div className="match-info">
                            <h3>{match.buyer_id}</h3>
                            <p>{match.country} • {match.industry}</p>
                            <p className="order-size">
                                Avg Order: {match.avg_order_tons.toFixed(1)} tons
                            </p>
                        </div>

                        <div className="match-score">
                            <div className="score-circle">
                                <span className="score-value">
                                    {match.match_percentage.toFixed(1)}%
                                </span>
                                <span className="score-label">Match</span>
                            </div>
                        </div>

                        <div className="compatibility-bars">
                            <div className="compat-bar">
                                <label>Industry</label>
                                <div className="bar">
                                    <div 
                                        className="bar-fill"
                                        style={{width: `${match.compatibility.industry * 100}%`}}
                                    />
                                </div>
                            </div>
                            <div className="compat-bar">
                                <label>Geography</label>
                                <div className="bar">
                                    <div 
                                        className="bar-fill"
                                        style={{width: `${match.compatibility.geographic * 100}%`}}
                                    />
                                </div>
                            </div>
                            <div className="compat-bar">
                                <label>Capacity</label>
                                <div className="bar">
                                    <div 
                                        className="bar-fill"
                                        style={{width: `${match.compatibility.capacity * 100}%`}}
                                    />
                                </div>
                            </div>
                            <div className="compat-bar">
                                <label>Strength</label>
                                <div className="bar">
                                    <div 
                                        className="bar-fill"
                                        style={{width: `${match.compatibility.buyer_strength * 100}%`}}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="buyer-scores">
                            <span>Intent: {(match.buyer_scores.intent_block * 100).toFixed(0)}%</span>
                            <span>Credibility: {(match.buyer_scores.credibility * 100).toFixed(0)}%</span>
                            <span>Trend: {(match.buyer_scores.trend_index * 100).toFixed(0)}%</span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Explanation Modal */}
            {explanation && selectedBuyer && (
                <div className="explanation-modal">
                    <div className="modal-content">
                        <button 
                            className="close-btn"
                            onClick={() => setExplanation(null)}
                        >
                            ×
                        </button>

                        <h2>Why This Match?</h2>
                        <h3>{selectedBuyer}</h3>

                        <div className="summary">
                            <p>{explanation.summary}</p>
                            <div className="match-score-large">
                                {explanation.match_percentage.toFixed(1)}%
                            </div>
                        </div>

                        <div className="strengths">
                            <h4>✓ Strengths</h4>
                            <ul>
                                {explanation.strengths.map((strength, idx) => (
                                    <li key={idx}>{strength}</li>
                                ))}
                            </ul>
                        </div>

                        {explanation.considerations.length > 0 && (
                            <div className="considerations">
                                <h4>• Considerations</h4>
                                <ul>
                                    {explanation.considerations.map((consideration, idx) => (
                                        <li key={idx}>{consideration}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};


// =============================================================================
// 3. CREATE EXPORTER PROFILE FORM
// =============================================================================

const CreateExporterForm = ({ onProfileCreated }) => {
    const [formData, setFormData] = useState({
        exporter_id: '',
        company_name: '',
        industry: 'Electronics',
        country: 'India',
        export_capacity_tons: 100,
        certifications: '',
        preferred_trade_regions: '',
        risk_tolerance_level: 'medium'
    });

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Parse comma-separated strings
        const payload = {
            ...formData,
            certifications: formData.certifications.split(',').map(c => c.trim()),
            preferred_trade_regions: formData.preferred_trade_regions.split(',').map(r => r.trim())
        };

        try {
            const response = await axios.post(`${API_BASE}/exporters`, payload);
            console.log('Profile created:', response.data);
            onProfileCreated(response.data.exporter.exporter_id);
        } catch (error) {
            console.error('Error creating profile:', error);
            alert('Failed to create profile: ' + error.message);
        }
    };

    return (
        <form className="create-exporter-form" onSubmit={handleSubmit}>
            <h2>Create Your Exporter Profile</h2>

            <div className="form-group">
                <label>Exporter ID</label>
                <input
                    type="text"
                    value={formData.exporter_id}
                    onChange={e => setFormData({...formData, exporter_id: e.target.value})}
                    placeholder="EXP_001"
                    required
                />
            </div>

            <div className="form-group">
                <label>Company Name</label>
                <input
                    type="text"
                    value={formData.company_name}
                    onChange={e => setFormData({...formData, company_name: e.target.value})}
                    placeholder="Your Company Name"
                    required
                />
            </div>

            <div className="form-group">
                <label>Industry</label>
                <select
                    value={formData.industry}
                    onChange={e => setFormData({...formData, industry: e.target.value})}
                >
                    <option>Electronics</option>
                    <option>Pharmaceuticals</option>
                    <option>Textiles</option>
                    <option>Automotive</option>
                    <option>Engineering</option>
                    <option>IT Software</option>
                    <option>Food</option>
                    <option>Agriculture</option>
                </select>
            </div>

            <div className="form-group">
                <label>Country</label>
                <input
                    type="text"
                    value={formData.country}
                    onChange={e => setFormData({...formData, country: e.target.value})}
                    placeholder="India"
                    required
                />
            </div>

            <div className="form-group">
                <label>Export Capacity (tons)</label>
                <input
                    type="number"
                    value={formData.export_capacity_tons}
                    onChange={e => setFormData({...formData, export_capacity_tons: parseFloat(e.target.value)})}
                    min="1"
                    required
                />
            </div>

            <div className="form-group">
                <label>Certifications (comma-separated)</label>
                <input
                    type="text"
                    value={formData.certifications}
                    onChange={e => setFormData({...formData, certifications: e.target.value})}
                    placeholder="ISO9001, CE, RoHS"
                />
            </div>

            <div className="form-group">
                <label>Preferred Trade Regions (comma-separated)</label>
                <input
                    type="text"
                    value={formData.preferred_trade_regions}
                    onChange={e => setFormData({...formData, preferred_trade_regions: e.target.value})}
                    placeholder="USA, Germany, UK, Singapore"
                    required
                />
            </div>

            <div className="form-group">
                <label>Risk Tolerance</label>
                <select
                    value={formData.risk_tolerance_level}
                    onChange={e => setFormData({...formData, risk_tolerance_level: e.target.value})}
                >
                    <option value="low">Low - Conservative, avoid risky buyers</option>
                    <option value="medium">Medium - Balanced approach</option>
                    <option value="high">High - Accept more risk for opportunities</option>
                </select>
            </div>

            <button type="submit" className="submit-btn">
                Create Profile & Find Matches
            </button>
        </form>
    );
};


// =============================================================================
// 4. MAIN APP COMPONENT
// =============================================================================

const ExporterMatchmakingApp = () => {
    const [currentView, setCurrentView] = useState('select'); // 'select', 'matches', 'create'
    const [selectedExporter, setSelectedExporter] = useState(null);

    const handleSelectExporter = (exporterId) => {
        setSelectedExporter(exporterId);
        setCurrentView('matches');
    };

    const handleProfileCreated = (exporterId) => {
        setSelectedExporter(exporterId);
        setCurrentView('matches');
    };

    return (
        <div className="exporter-matchmaking-app">
            <nav className="app-nav">
                <button onClick={() => setCurrentView('select')}>
                    Select Profile
                </button>
                <button onClick={() => setCurrentView('create')}>
                    Create New Profile
                </button>
                {selectedExporter && (
                    <button onClick={() => setCurrentView('matches')}>
                        View Matches
                    </button>
                )}
            </nav>

            <div className="app-content">
                {currentView === 'select' && (
                    <ExporterSelector onSelectExporter={handleSelectExporter} />
                )}

                {currentView === 'create' && (
                    <CreateExporterForm onProfileCreated={handleProfileCreated} />
                )}

                {currentView === 'matches' && selectedExporter && (
                    <PersonalizedMatches exporterId={selectedExporter} />
                )}
            </div>
        </div>
    );
};


// =============================================================================
// 5. SAMPLE CSS (exporter-matchmaking.css)
// =============================================================================

const sampleCSS = `
.exporter-matchmaking-app {
    font-family: 'Inter', -apple-system, sans-serif;
    max-width: 1400px;
    margin: 0 auto;
    padding: 20px;
}

.app-nav {
    display: flex;
    gap: 10px;
    margin-bottom: 30px;
    border-bottom: 2px solid #e0e0e0;
    padding-bottom: 10px;
}

.app-nav button {
    padding: 10px 20px;
    background: #f0f0f0;
    border: none;
    border-radius: 5px;
    cursor: pointer;
    font-weight: 500;
}

.app-nav button:hover {
    background: #e0e0e0;
}

/* Exporter Selector */
.exporter-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 20px;
}

.exporter-card {
    border: 2px solid #e0e0e0;
    border-radius: 10px;
    padding: 20px;
    cursor: pointer;
    transition: all 0.3s;
}

.exporter-card:hover {
    border-color: #4CAF50;
    transform: translateY(-5px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}

.risk-badge {
    display: inline-block;
    padding: 4px 12px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
    text-transform: uppercase;
}

.risk-badge.low { background: #FFE0B2; color: #E65100; }
.risk-badge.medium { background: #FFF9C4; color: #F57F17; }
.risk-badge.high { background: #FFCDD2; color: #C62828; }

/* Matches List */
.match-card {
    border: 1px solid #e0e0e0;
    border-radius: 10px;
    padding: 20px;
    margin-bottom: 15px;
    display: flex;
    align-items: center;
    gap: 20px;
    cursor: pointer;
    transition: all 0.3s;
}

.match-card:hover {
    border-color: #4CAF50;
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.match-rank {
    font-size: 24px;
    font-weight: bold;
    color: #9E9E9E;
    min-width: 40px;
}

.match-score .score-circle {
    width: 80px;
    height: 80px;
    border-radius: 50%;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: white;
}

.score-value {
    font-size: 20px;
    font-weight: bold;
}

.score-label {
    font-size: 10px;
    text-transform: uppercase;
}

/* Compatibility Bars */
.compatibility-bars {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.compat-bar {
    display: flex;
    align-items: center;
    gap: 10px;
}

.compat-bar label {
    min-width: 80px;
    font-size: 12px;
    color: #666;
}

.bar {
    flex: 1;
    height: 8px;
    background: #f0f0f0;
    border-radius: 4px;
    overflow: hidden;
}

.bar-fill {
    height: 100%;
    background: linear-gradient(90deg, #4CAF50, #8BC34A);
    transition: width 0.5s;
}

/* Explanation Modal */
.explanation-modal {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0,0,0,0.7);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
}

.modal-content {
    background: white;
    border-radius: 15px;
    padding: 30px;
    max-width: 600px;
    max-height: 80vh;
    overflow-y: auto;
}

.strengths ul, .considerations ul {
    list-style: none;
    padding: 0;
}

.strengths li, .considerations li {
    padding: 8px 0;
    border-bottom: 1px solid #f0f0f0;
}

.strengths li::before {
    content: "✓ ";
    color: #4CAF50;
    font-weight: bold;
}

.considerations li::before {
    content: "• ";
    color: #FF9800;
    font-weight: bold;
}
`;


export default ExporterMatchmakingApp;
