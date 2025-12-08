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

    def append_to_trace(self, name: str, x: float | list, y: float | list, 
                       max_points: int | None = None, color: str | None = None):
        """
        Appends new data point(s) to an existing trace. Creates the trace if it doesn't exist.
        
        Args:
            name: Name of the trace to append to
            x: Single value or list of x values to append
            y: Single value or list of y values to append
            max_points: Maximum number of points to keep (rolling window). If None, keeps all points.
            color: Color for the trace (only used when creating new trace)
        """
        # Convert single values to lists
        x_values = [x] if not isinstance(x, list) else x
        y_values = [y] if not isinstance(y, list) else y
        
        # Find existing trace
        trace_index = None
        for i, trace in enumerate(self._traces):
            if trace['name'] == name:
                trace_index = i
                break
        
        if trace_index is not None:
            # Append to existing trace
            updated = list(self._traces)
            existing_trace = updated[trace_index].copy()
            
            # Append new data
            new_x = list(existing_trace['x']) + x_values
            new_y = list(existing_trace['y']) + y_values
            
            # Apply rolling window if max_points is specified
            if max_points is not None and len(new_x) > max_points:
                new_x = new_x[-max_points:]
                new_y = new_y[-max_points:]
            
            existing_trace['x'] = new_x
            existing_trace['y'] = new_y
            updated[trace_index] = existing_trace
            self._traces = updated
        else:
            # Create new trace if it doesn't exist
            new_trace = {
                "x": x_values,
                "y": y_values,
                "name": name,
                "type": "scatter",
                "mode": "lines",
            }
            if color:
                new_trace["marker"] = {"color": color}
            self._traces = list(self._traces) + [new_trace]

    def clear(self):
        """Clears all plots"""
        self._traces = []
