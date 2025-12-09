from pydase.data_service.data_service import DataService
from typing import List, Dict, Any, Tuple, Optional
from contextlib import contextmanager

class MultiLinePlot(DataService):

    def __init__(self, title="Multi-Sensor View", xaxis_title="Time (s)", yaxis_title="Voltage (V)", auto_update=True):
        super().__init__()
        self._title = title
        self._xaxis_title = xaxis_title
        self._yaxis_title = yaxis_title
        self._xlim: List[Optional[float]] = [None, None]
        self._ylim: List[Optional[float]] = [None, None]
        self._auto_update = auto_update

        # This list will hold our plot data.
        # Structure: [{'x': [...], 'y': [...], 'name': 'Sensor A'}, ...]
        self._traces: List[Dict[str, Any]] = []
        
        # Cursors (vertical and horizontal lines)
        self._cursors: List[Dict[str, Any]] = []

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
    def xlim(self) -> List[Optional[float]]:
        return self._xlim

    @property
    def ylim(self) -> List[Optional[float]]:
        return self._ylim

    @property
    def traces(self) -> List[Dict[str, Any]]:
        return self._traces
    
    @property
    def cursors(self) -> List[Dict[str, Any]]:
        return self._cursors

    @property
    def auto_update(self) -> bool:
        """Whether changes trigger immediate updates to frontend."""
        return self._auto_update
    
    @auto_update.setter
    def auto_update(self, value: bool):
        """Enable or disable automatic updates."""
        self._auto_update = value

    def show(self):
        """
        Manually trigger an update to the frontend.
        
        Use this when auto_update is disabled to batch multiple changes
        into a single frontend update.
        
        Example:
            plotter.auto_update = False
            plotter.set_trace("A", x1, y1)
            plotter.set_trace("B", x2, y2)
            plotter.set_trace("C", x3, y3)
            plotter.show()  # Single update with all 3 traces
        """
        # Force a property update by reassigning
        self._traces = list(self._traces)
    
    @contextmanager
    def batch_update(self):
        """
        Context manager for batching multiple updates.
        
        Example:
            with plotter.batch_update():
                plotter.set_trace("A", x1, y1)
                plotter.set_trace("B", x2, y2)
                plotter.add_vertical_cursor("threshold", 5.0)
            # Single update sent here
        """
        previous_auto_update = self._auto_update
        self._auto_update = False
        try:
            yield
        finally:
            self._auto_update = previous_auto_update
            if previous_auto_update:
                self.show()

    def set_xlim(self, limits: Tuple[Optional[float], Optional[float]]):
        """
        Set the x-axis limits.
        
        Args:
            limits: Tuple of (min, max). Use None for automatic scaling.
                   Examples: (0, 10), (None, 10), (0, None), (None, None)
        """
        self._xlim = [limits[0], limits[1]]
        if self._auto_update:
            # Trigger update by reassigning list
            self._xlim = list(self._xlim)

    def set_ylim(self, limits: Tuple[Optional[float], Optional[float]]):
        """
        Set the y-axis limits.
        
        Args:
            limits: Tuple of (min, max). Use None for automatic scaling.
                   Examples: (-1, 1), (None, 1), (-1, None), (None, None)
        """
        self._ylim = [limits[0], limits[1]]
        if self._auto_update:
            # Trigger update by reassigning list
            self._ylim = list(self._ylim)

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
        if self._auto_update:
            self._traces = list(self._traces) + [new_trace]
        else:
            # Direct append without triggering update
            self._traces.append(new_trace)

    def set_histogram(self, name: str, bin_edges: list, counts: list, color: str = None):
        """
        Updates an existing histogram or creates a new one if the name doesn't exist.
        
        Args:
            name: Name of the histogram
            bin_edges: Bin edges (x-values). Should have length n+1 for n bins.
                      The center of each bin will be used for plotting.
            counts: Counts in each bin (y-values). Should have length n.
            color: Color for the histogram bars
            
        Example:
            counts, bin_edges = np.histogram(data, bins=20)
            plotter.set_histogram("Distribution", bin_edges, counts, color="orange")
        """
        # Calculate bin centers from edges
        bin_centers = []
        for i in range(len(bin_edges) - 1):
            bin_centers.append((bin_edges[i] + bin_edges[i + 1]) / 2)
        
        new_histogram = {
            "x": bin_centers,
            "y": counts,
            "name": name,
            "type": "histogram",
        }
        
        if color:
            new_histogram["marker"] = {"color": color}

        # Check if histogram already exists to update it
        for i, trace in enumerate(self.traces):
            if trace['name'] == name and trace.get('type') == 'histogram':
                updated = list(self._traces)
                updated[i] = new_histogram
                self._traces = updated
                return

        # If not found, append as new histogram
        if self._auto_update:
            self._traces = list(self._traces) + [new_histogram]
        else:
            self._traces.append(new_histogram)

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
            if trace['name'] == name and trace.get('type') != 'histogram':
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
            
            if self._auto_update:
                self._traces = list(self._traces) + [new_trace]
            else:
                self._traces.append(new_trace)

    def clear(self):
        """Clears all plots"""
        self._traces = []
        
    def add_vertical_cursor(self, name: str, x: float, color: str = None, line_width: float = 2, line_style: str = "solid"):
        """
        Add or update a vertical cursor line at a specific x position.
        
        Args:
            name: Unique name for the cursor
            x: X-axis position for the vertical line
            color: Line color (default: red)
            line_width: Line width in pixels (default: 2)
            line_style: Line style - "solid", "dashed", or "dotted" (default: "solid")
        """
        new_cursor = {
            "name": name,
            "type": "vertical",
            "position": x,
            "color": color or "red",
            "line_width": line_width,
            "line_style": line_style,
        }
        
        # Check if cursor already exists
        for i, cursor in enumerate(self._cursors):
            if cursor['name'] == name:
                updated = list(self._cursors)
                updated[i] = new_cursor
                self._cursors = updated
                return
        
        # Add new cursor
        if self._auto_update:
            self._cursors = list(self._cursors) + [new_cursor]
        else:
            self._cursors.append(new_cursor)

    def add_horizontal_cursor(self, name: str, y: float, color: str = None, line_width: float = 2, line_style: str = "solid"):
        """
        Add or update a horizontal cursor line at a specific y position.
        
        Args:
            name: Unique name for the cursor
            y: Y-axis position for the horizontal line
            color: Line color (default: red)
            line_width: Line width in pixels (default: 2)
            line_style: Line style - "solid", "dashed", or "dotted" (default: "solid")
        """
        new_cursor = {
            "name": name,
            "type": "horizontal",
            "position": y,
            "color": color or "red",
            "line_width": line_width,
            "line_style": line_style,
        }
        
        # Check if cursor already exists
        for i, cursor in enumerate(self._cursors):
            if cursor['name'] == name:
                updated = list(self._cursors)
                updated[i] = new_cursor
                self._cursors = updated
                return
        
        # Add new cursor
        if self._auto_update:
            self._cursors = list(self._cursors) + [new_cursor]
        else:
            self._cursors.append(new_cursor)

    def remove_cursor(self, name: str):
        """
        Remove a cursor by name.
        
        Args:
            name: Name of the cursor to remove
        """
        self._cursors = [c for c in self._cursors if c['name'] != name]

    def clear_cursors(self):
        """Remove all cursors."""
        self._cursors = []
