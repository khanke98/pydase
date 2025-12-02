from pydase.data_service.data_service import DataService
from typing import List, Dict, Any

class MultiLinePlot(DataService):

    def __init__(self, title="Multi-Sensor View", xaxis_title="Time (s)", yaxis_title="Voltage (V)"):
        super().__init__()
        self._title = title
        self._xaxis_title = xaxis_title
        self._yaxis_title = yaxis_title

        # This list will hold our plot data.
        # Structure: [{'x': [...], 'y': [...], 'name': 'Sensor A'}, ...]
        self._traces: List[Dict[str, Any]] = []

    @property
    def title(self) -> str:
        return self._title

    @title.setter
    def title(self, value: str):
        self._title = value

    @property
    def xaxis_title(self) -> str:
        return self._xaxis_title

    @property
    def yaxis_title(self) -> str:
        return self._yaxis_title
    @property
    def traces(self) -> List[Dict[str, Any]]:
        return self._traces
    
    def set_trace(self, name: str, x: list, y: list, color: str = None):
        """
        Updates an existing trace or creates a new one if the name doesn't exist.
        """
        # Create the trace dictionary
        new_trace = {
            "x": x,
            "y": y,
            "name": name,
            "type": "scatter",
            "mode": "lines",
        }
        
        # Optional: Allow setting color from Python
        if color:
            new_trace["marker"] = {"color": color}

        # Check if trace already exists to update it (preserving index order)
        for i, trace in enumerate(self.traces):
            if trace['name'] == name:
                # Reassign a NEW list reference so change detection triggers in frontend
                updated = list(self._traces)
                updated[i] = new_trace
                self._traces = updated
                return

        # If not found, append as a new trace
        self._traces = list(self._traces) + [new_trace]

    def clear(self):
        """Clears all plots"""
        self._traces = []
