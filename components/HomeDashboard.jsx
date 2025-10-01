'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Calendar, BookOpen, TrendingUp, Award } from 'lucide-react';

export default function HomeDashboard({ student, onNavigate }) {
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  
  return (
    <div className="p-6 space-y-6 overflow-y-auto h-full">
      <div>
        <h1 className="text-3xl font-bold">Welcome back, {student.name}! 👋</h1>
        <p className="text-muted-foreground mt-1">{today}</p>
      </div>

      {/* Today's Schedule */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Today's Schedule
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
            <div>
              <p className="font-semibold">Math Tuition</p>
              <p className="text-sm text-muted-foreground">Chapter 5: Algebra</p>
            </div>
            <Badge>4:00 PM</Badge>
          </div>
          <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
            <div>
              <p className="font-semibold">Science Study Session</p>
              <p className="text-sm text-muted-foreground">Physics - Forces</p>
            </div>
            <Badge>6:00 PM</Badge>
          </div>
          <Button variant="outline" className="w-full" onClick={() => onNavigate('planner')}>
            View Full Schedule
          </Button>
        </CardContent>
      </Card>

      {/* Progress Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="h-4 w-4" />
              Subject Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm">Mathematics</span>
                <span className="text-sm font-semibold">75%</span>
              </div>
              <Progress value={75} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm">Science</span>
                <span className="text-sm font-semibold">60%</span>
              </div>
              <Progress value={60} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm">Geography</span>
                <span className="text-sm font-semibold">45%</span>
              </div>
              <Progress value={45} className="h-2" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4" />
              Upcoming Exams
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-2 border rounded">
              <div>
                <p className="font-semibold text-sm">Math Unit Test</p>
                <p className="text-xs text-muted-foreground">Chapters 1-5</p>
              </div>
              <Badge variant="destructive">5 days</Badge>
            </div>
            <div className="flex items-center justify-between p-2 border rounded">
              <div>
                <p className="font-semibold text-sm">Science Practical</p>
                <p className="text-xs text-muted-foreground">Lab Assessment</p>
              </div>
              <Badge variant="outline">12 days</Badge>
            </div>
            <Button variant="outline" className="w-full" onClick={() => onNavigate('exams')}>
              View All Exams
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Study Streak */}
      <Card className="bg-gradient-to-r from-purple-50 to-blue-50">
        <CardContent className="flex items-center justify-between p-6">
          <div>
            <p className="text-2xl font-bold">7 Day Streak! 🔥</p>
            <p className="text-sm text-muted-foreground">Keep up the great work!</p>
          </div>
          <Award className="h-12 w-12 text-purple-500" />
        </CardContent>
      </Card>
    </div>
  );
}
